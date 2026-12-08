import { useRef, useState } from 'react'
import logo from '../assets/ilovelee.webp'
import whiteRocks from '../assets/whiterock.webp'
import { assignBusinessSlugs } from '../lib/businessDirectory'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import EventDescription from './EventDescription'
import {
  createTripPlan,
  leeDateKey,
  leeLocalInputToDate,
  TRIP_GROUPS,
  TRIP_INTERESTS,
  TRIP_PACES,
  validateTripWindow,
} from '../lib/tripPlanner'
import './TripPlanner.css'

const BUSINESS_COLUMNS = [
  'id',
  'name',
  'category',
  'description',
  'address',
  'phone',
  'website_url',
].join(',')

const EVENT_COLUMNS = [
  'id',
  'title',
  'description',
  'start_at',
  'end_at',
  'all_day',
  'location_name',
  'address',
  'website_url',
  'category',
].join(',')

const SAVED_TRIP_KEY = 'discoverleeva:saved-trip:v1'

const dateHeadingFormatter = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

const shortDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

function dateKeyToDate(value) {
  return new Date(`${value}T12:00:00Z`)
}

function addUtcDays(date, days) {
  const next = new Date(date)
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

function inputDateKey(date) {
  return date.toISOString().slice(0, 10)
}

function getDefaultTripWindow() {
  const today = dateKeyToDate(leeDateKey(new Date()))
  const daysUntilFriday = (5 - today.getUTCDay() + 7) % 7 || 7
  const friday = addUtcDays(today, daysUntilFriday)
  const sunday = addUtcDays(friday, 2)

  return {
    arrival: `${inputDateKey(friday)}T15:00`,
    departure: `${inputDateKey(sunday)}T12:00`,
  }
}

function loadSavedTrip() {
  if (typeof window === 'undefined') return null

  try {
    const savedTrip = JSON.parse(window.localStorage.getItem(SAVED_TRIP_KEY))
    return savedTrip?.version === 1 && savedTrip?.plan ? savedTrip : null
  } catch {
    return null
  }
}

function tripTitleFor(interests) {
  if (interests.includes('family')) return 'A Lee County Family Getaway'
  if (interests.includes('outdoors') && interests.includes('food')) return 'Mountain Days & Local Flavor'
  if (interests.includes('heritage') && interests.includes('events')) return 'Stories, Stages & Small Towns'
  if (interests.includes('scenic')) return 'The Slow Road Through Lee County'
  if (interests.includes('outdoors')) return 'A Lee County Mountain Escape'
  return 'Your Lee County Getaway'
}

function optionLabel(options, optionId) {
  return options.find(({ id }) => id === optionId)?.label ?? optionId
}

function formatInputDate(value) {
  if (!value) return ''
  return shortDateFormatter.format(dateKeyToDate(value.slice(0, 10)))
}

function formatDateHeading(value) {
  return dateHeadingFormatter.format(dateKeyToDate(value))
}

function businessListingHref(business) {
  return business?.slug ? `/directory/${business.slug}/` : '/directory/'
}

function businessMapHref(business) {
  const query = [business?.name, business?.address].filter(Boolean).join(', ')
  return query
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    : null
}

function InterestOption({ interest, selected, onChange }) {
  return (
    <label className={`trip-interest${selected ? ' selected' : ''}`}>
      <input
        type="checkbox"
        checked={selected}
        onChange={() => onChange(interest.id)}
      />
      <span className="trip-interest-check" aria-hidden="true">{selected ? '✓' : ''}</span>
      <span>
        <strong>{interest.label}</strong>
        <small>{interest.hint}</small>
      </span>
    </label>
  )
}

function PlanItem({ item }) {
  return (
    <article className="trip-plan-item">
      <div className="trip-plan-time">
        <span>{item.time}</span>
        <small>{item.source}</small>
      </div>
      <div className="trip-plan-copy">
        <h4>{item.title}</h4>
        <p className="trip-plan-location">{item.location}</p>
        <EventDescription description={item.description} />
        <div className="trip-plan-actions">
          <a
            href={item.href}
            {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {item.actionLabel}
          </a>
          {item.externalHref && (
            <a href={item.externalHref} target="_blank" rel="noopener noreferrer">
              Website or map
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

function TripPrintDocument({
  tripTitle,
  tripDateSummary,
  groupLabel,
  paceLabel,
  selectedInterestLabels,
  plan,
  loadedAt,
}) {
  return (
    <article className="trip-print-document" aria-label="Printable Lee County itinerary">
      <header className="trip-print-cover">
        <div className="trip-print-brand">
          <img src={logo} alt="I Love Lee" />
          <span>I Love Lee · Virginia</span>
        </div>
        <p className="trip-print-kicker">Personalized trip guide</p>
        <h1>{tripTitle}</h1>
        <p className="trip-print-dates">{tripDateSummary}</p>
      </header>

      <section className="trip-print-summary" aria-label="Trip summary">
        <p><strong>Traveling as:</strong> {groupLabel}</p>
        <p><strong>Travel style:</strong> {paceLabel}</p>
        <p><strong>Interests:</strong> {selectedInterestLabels.join(', ')}</p>
      </section>

      <div className="trip-print-days">
        {plan.days.map((day) => (
          <section className="trip-print-day" key={day.dateKey}>
            <header>
              <p>Day {day.dayNumber}</p>
              <h2>{formatDateHeading(day.dateKey)}</h2>
            </header>
            {day.items.length ? day.items.map((item) => (
              <article className="trip-print-stop" key={item.id}>
                <p className="trip-print-stop-meta">{item.time} · {item.source}</p>
                <h3>{item.title}</h3>
                <p className="trip-print-location">{item.location}</p>
                <EventDescription
                  description={item.description}
                  className="trip-print-description"
                  linkClassName="trip-print-flyer-link"
                />
              </article>
            )) : (
              <p>Keep this time open for travel, rest, or a spontaneous local stop.</p>
            )}
          </section>
        ))}
      </div>

      {plan.dining?.length > 0 && (
        <section className="trip-print-recommendations">
          <h2>Places to eat</h2>
          {plan.dining.map((business) => (
            <article key={business.id}>
              <h3>{business.name}</h3>
              <p>{business.address || 'Lee County, Virginia'}</p>
            </article>
          ))}
        </section>
      )}

      {plan.lodging?.length > 0 && (
        <section className="trip-print-recommendations">
          <h2>Places to stay</h2>
          {plan.lodging.map((business) => (
            <article key={business.id}>
              <h3>{business.name}</h3>
              <p>{business.address || 'Lee County, Virginia'}</p>
            </article>
          ))}
        </section>
      )}

      <p className="trip-print-note">
        Confirm hours, event details, trail conditions, and travel times before you go.
      </p>
      <footer className="trip-print-document-footer">
        <strong>discoverleeva.com/trip-planner</strong>
        <span>Plan updated {loadedAt?.toLocaleDateString() ?? 'today'}</span>
      </footer>
    </article>
  )
}

function ItineraryMap({ days }) {
  const stops = days.flatMap((day) => day.items
    .filter((item) => item.location)
    .map((item) => ({
      ...item,
      dayNumber: day.dayNumber,
      mapId: `${day.dateKey}-${item.id}`,
      mapQuery: `${item.title}, ${item.location}`,
    })))
  const [selectedStopId, setSelectedStopId] = useState(stops[0]?.mapId ?? '')
  const selectedStop = stops.find((stop) => stop.mapId === selectedStopId) ?? stops[0]

  if (!selectedStop) return null

  const routeStops = stops.slice(0, 9)
  const routeUrl = routeStops.length > 1
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(routeStops[0].mapQuery)}&destination=${encodeURIComponent(routeStops.at(-1).mapQuery)}&waypoints=${encodeURIComponent(routeStops.slice(1, -1).map(({ mapQuery }) => mapQuery).join('|'))}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedStop.mapQuery)}`
  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(selectedStop.mapQuery)}&output=embed`

  return (
    <section className="trip-map" aria-labelledby="trip-map-heading">
      <div className="trip-map-heading">
        <div>
          <p>See the plan on the map</p>
          <h3 id="trip-map-heading">Explore your stops</h3>
          <span>Select a stop to move the map, or open the route for driving directions.</span>
        </div>
        <a href={routeUrl} target="_blank" rel="noopener noreferrer">Open full route in Google Maps</a>
      </div>
      <div className="trip-map-layout">
        <div className="trip-map-stops" aria-label="Itinerary map stops">
          {stops.map((stop, index) => (
            <button
              type="button"
              className={stop.mapId === selectedStop.mapId ? 'selected' : undefined}
              aria-pressed={stop.mapId === selectedStop.mapId}
              onClick={() => setSelectedStopId(stop.mapId)}
              key={stop.mapId}
            >
              <span>{index + 1}</span>
              <span>
                <strong>{stop.title}</strong>
                <small>Day {stop.dayNumber} · {stop.location}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="trip-map-frame">
          <iframe
            key={selectedStop.mapId}
            title={`Map showing ${selectedStop.title}`}
            src={mapUrl}
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div>
            <strong>{selectedStop.title}</strong>
            <span>{selectedStop.location}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function TripPlanner() {
  const [defaultWindow] = useState(getDefaultTripWindow)
  const errorRef = useRef(null)
  const resultsRef = useRef(null)
  const [step, setStep] = useState(1)
  const [arrival, setArrival] = useState(defaultWindow.arrival)
  const [departure, setDeparture] = useState(defaultWindow.departure)
  const [interests, setInterests] = useState(['outdoors', 'heritage', 'food', 'events'])
  const [pace, setPace] = useState('balanced')
  const [groupType, setGroupType] = useState('couple')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [plan, setPlan] = useState(null)
  const [tripData, setTripData] = useState({ businesses: [], events: [] })
  const [sourceIssues, setSourceIssues] = useState([])
  const [loadedAt, setLoadedAt] = useState(null)
  const [variation, setVariation] = useState(0)
  const [savedTrip, setSavedTrip] = useState(loadSavedTrip)
  const [saveNotice, setSaveNotice] = useState('')

  const showError = (message) => {
    setError(message)
    window.setTimeout(() => errorRef.current?.focus(), 0)
  }

  const continueToInterests = (event) => {
    event.preventDefault()
    const message = validateTripWindow(arrival, departure)
    if (message) {
      showError(message)
      return
    }
    setError('')
    setStep(2)
  }

  const toggleInterest = (interestId) => {
    setInterests((current) => (
      current.includes(interestId)
        ? current.filter((item) => item !== interestId)
        : [...current, interestId]
    ))
  }

  const buildPlan = async (event) => {
    event.preventDefault()
    if (interests.length === 0) {
      showError('Choose at least one interest, or use the “Surprise me” option.')
      return
    }

    setError('')
    setLoading(true)
    const issues = []
    let businesses = []
    let events = []

    if (isSupabaseConfigured) {
      const startIso = leeLocalInputToDate(arrival).toISOString()
      const endIso = leeLocalInputToDate(departure).toISOString()
      const [businessResult, eventResult] = await Promise.all([
        supabase
          .from('businesses')
          .select(BUSINESS_COLUMNS)
          .eq('status', 'approved')
          .order('name', { ascending: true }),
        supabase
          .from('events')
          .select(EVENT_COLUMNS)
          .eq('status', 'approved')
          .eq('is_published', true)
          .lt('start_at', endIso)
          .or(`end_at.gte.${startIso},and(end_at.is.null,start_at.gte.${startIso})`)
          .order('start_at', { ascending: true }),
      ])

      if (businessResult.error) {
        issues.push('The business directory could not be refreshed, so this plan uses Lee County highlights only.')
      } else {
        businesses = assignBusinessSlugs(businessResult.data ?? [])
      }

      if (eventResult.error) {
        issues.push('The events calendar could not be refreshed, so confirm current events on the calendar page.')
      } else {
        events = eventResult.data ?? []
      }
    } else {
      issues.push('Live directory and calendar data are not configured in this preview. The itinerary uses Lee County highlights only.')
    }

    const nextPlan = createTripPlan({
      arrival,
      departure,
      interests,
      pace,
      groupType,
      businesses,
      events,
      variation: 0,
    })

    setTripData({ businesses, events })
    setPlan(nextPlan)
    setSourceIssues(issues)
    setLoadedAt(new Date())
    setVariation(0)
    setSaveNotice('')
    setStep(3)
    setLoading(false)
    window.setTimeout(() => resultsRef.current?.focus(), 0)
  }

  const refreshPlan = () => {
    const nextVariation = variation + 1
    setVariation(nextVariation)
    setPlan(createTripPlan({
      arrival,
      departure,
      interests,
      pace,
      groupType,
      businesses: tripData.businesses,
      events: tripData.events,
      variation: nextVariation,
    }))
    setSaveNotice('A new mix is ready. Save it when it feels right.')
  }

  const saveTrip = () => {
    const savedAt = new Date().toISOString()
    const payload = {
      version: 1,
      savedAt,
      loadedAt: loadedAt?.toISOString() ?? null,
      arrival,
      departure,
      interests,
      pace,
      groupType,
      plan,
      tripData,
      sourceIssues,
      variation,
    }

    try {
      window.localStorage.setItem(SAVED_TRIP_KEY, JSON.stringify(payload))
      setSavedTrip(payload)
      setSaveNotice('Trip saved on this device. You can return to it from this page.')
    } catch {
      setSaveNotice('This browser could not save the trip. Use “Save as PDF” to keep a copy.')
    }
  }

  const openSavedTrip = () => {
    if (!savedTrip) return
    setArrival(savedTrip.arrival)
    setDeparture(savedTrip.departure)
    setInterests(savedTrip.interests)
    setPace(savedTrip.pace)
    setGroupType(savedTrip.groupType)
    setPlan(savedTrip.plan)
    setTripData(savedTrip.tripData ?? { businesses: [], events: [] })
    setSourceIssues(savedTrip.sourceIssues ?? [])
    setVariation(savedTrip.variation ?? 0)
    setLoadedAt(savedTrip.loadedAt ? new Date(savedTrip.loadedAt) : null)
    setSaveNotice('Saved trip opened. Live listings reflect the last time this trip was built.')
    setStep(3)
    window.setTimeout(() => resultsRef.current?.focus(), 0)
  }

  const removeSavedTrip = () => {
    try {
      window.localStorage.removeItem(SAVED_TRIP_KEY)
    } catch {
      // The visible state can still be cleared when storage is unavailable.
    }
    setSavedTrip(null)
    setSaveNotice('')
  }

  const tripDateSummary = `${formatInputDate(arrival)} to ${formatInputDate(departure)}`
  const selectedInterestLabels = TRIP_INTERESTS
    .filter(({ id }) => interests.includes(id))
    .map(({ label }) => label)
  const tripTitle = tripTitleFor(interests)
  const totalStops = plan?.days.reduce((total, day) => total + day.items.length, 0) ?? 0
  const groupLabel = optionLabel(TRIP_GROUPS, groupType)
  const paceLabel = optionLabel(TRIP_PACES, pace)

  return (
    <section className="trip-planner" aria-labelledby="trip-planner-heading">
      <aside className="trip-community-banner" aria-labelledby="trip-community-title">
        <div className="trip-community-banner-copy">
          <p>Lee County businesses &amp; event organizers</p>
          <h2 id="trip-community-title">Help visitors discover what you offer</h2>
          <span>
            Approved business listings and calendar events are eligible to appear in trip plans
            when they match a visitor&apos;s dates and interests. Submissions are free.
          </span>
        </div>
        <div className="trip-community-actions">
          <a className="trip-community-primary" href="/directory/">Submit a business</a>
          <a className="trip-community-secondary" href="/calendar/">Submit an event</a>
        </div>
      </aside>

      <div className="trip-planner-poster">
        <img src={whiteRocks} alt="White Rocks overlooking Powell Valley in Lee County, Virginia" />
        <div>
          <p>Built around your dates</p>
          <h2 id="trip-planner-heading">A Lee County trip that fits your time</h2>
          <span>Live events + approved local businesses + can’t-miss county highlights</span>
        </div>
      </div>

      {savedTrip && step === 1 && (
        <aside className="trip-saved-resume" aria-label="Saved trip">
          <div className="trip-saved-mark">
            <img src={logo} alt="" aria-hidden="true" />
          </div>
          <div>
            <p>Saved on this device</p>
            <h3>{tripTitleFor(savedTrip.interests ?? [])}</h3>
            <span>{formatInputDate(savedTrip.arrival)} to {formatInputDate(savedTrip.departure)}</span>
          </div>
          <div className="trip-saved-actions">
            <button type="button" className="trip-primary-button" onClick={openSavedTrip}>Open saved trip</button>
            <button type="button" className="trip-text-button" onClick={removeSavedTrip}>Remove</button>
          </div>
        </aside>
      )}

      <ol className="trip-steps" aria-label="Trip planning progress">
        <li className={step >= 1 ? 'active' : undefined} aria-current={step === 1 ? 'step' : undefined}>
          <span>1</span> Your dates
        </li>
        <li className={step >= 2 ? 'active' : undefined} aria-current={step === 2 ? 'step' : undefined}>
          <span>2</span> Your style
        </li>
        <li className={step >= 3 ? 'active' : undefined} aria-current={step === 3 ? 'step' : undefined}>
          <span>3</span> Your plan
        </li>
      </ol>

      {error && (
        <p ref={errorRef} className="trip-error" role="alert" tabIndex="-1">{error}</p>
      )}

      {step === 1 && (
        <form className="trip-panel trip-date-panel" onSubmit={continueToInterests}>
          <div className="trip-panel-heading">
            <p>First things first</p>
            <h3>When are you coming to Lee?</h3>
            <span>Enter local Lee County time. Plan a day trip, a week away, or a vacation of up to 30 nights.</span>
          </div>
          <div className="trip-date-grid">
            <label>
              <span>Arriving</span>
              <input
                type="datetime-local"
                value={arrival}
                onChange={(event) => setArrival(event.target.value)}
                required
              />
            </label>
            <label>
              <span>Heading home</span>
              <input
                type="datetime-local"
                value={departure}
                min={arrival}
                onChange={(event) => setDeparture(event.target.value)}
                required
              />
            </label>
          </div>
          <div className="trip-panel-footer">
            <span>Times are planned in Eastern Time.</span>
            <button className="trip-primary-button" type="submit">Choose my interests</button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form className="trip-panel" onSubmit={buildPlan}>
          <div className="trip-panel-heading">
            <p>{tripDateSummary}</p>
            <h3>What sounds like your kind of trip?</h3>
            <span>Pick as many as you like. We’ll blend your choices with what is happening during your stay.</span>
          </div>

          <fieldset className="trip-interest-fieldset">
            <legend>Interests</legend>
            <div className="trip-interest-grid">
              {TRIP_INTERESTS.map((interest) => (
                <InterestOption
                  key={interest.id}
                  interest={interest}
                  selected={interests.includes(interest.id)}
                  onChange={toggleInterest}
                />
              ))}
            </div>
            <button
              className="trip-text-button"
              type="button"
              onClick={() => setInterests(['outdoors', 'heritage', 'food', 'shopping', 'events', 'scenic'])}
            >
              Surprise me with a local mix
            </button>
          </fieldset>

          <div className="trip-preference-grid">
            <fieldset>
              <legend>Who is coming?</legend>
              <div className="trip-segmented">
                {TRIP_GROUPS.map((group) => (
                  <label key={group.id}>
                    <input
                      type="radio"
                      name="group-type"
                      value={group.id}
                      checked={groupType === group.id}
                      onChange={() => setGroupType(group.id)}
                    />
                    <span>{group.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>How full should the day feel?</legend>
              <div className="trip-pace-list">
                {TRIP_PACES.map((paceOption) => (
                  <label key={paceOption.id} className={pace === paceOption.id ? 'selected' : undefined}>
                    <input
                      type="radio"
                      name="pace"
                      value={paceOption.id}
                      checked={pace === paceOption.id}
                      onChange={() => setPace(paceOption.id)}
                    />
                    <span>
                      <strong>{paceOption.label}</strong>
                      <small>{paceOption.hint}</small>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="trip-panel-footer">
            <button className="trip-secondary-button" type="button" onClick={() => setStep(1)}>Edit dates</button>
            <button className="trip-primary-button" type="submit" disabled={loading}>
              {loading ? 'Checking local listings…' : 'Build my Lee County trip'}
            </button>
          </div>
        </form>
      )}

      {step === 3 && plan && (
        <div className="trip-results">
          <TripPrintDocument
            tripTitle={tripTitle}
            tripDateSummary={tripDateSummary}
            groupLabel={groupLabel}
            paceLabel={paceLabel}
            selectedInterestLabels={selectedInterestLabels}
            plan={plan}
            loadedAt={loadedAt}
          />

          <div className="trip-screen-document">
          <div className="trip-keepsake-cover">
            <img className="trip-keepsake-image" src={whiteRocks} alt="White Rocks overlooking Powell Valley" />
            <div className="trip-keepsake-shade" />
            <div className="trip-keepsake-brand">
              <img src={logo} alt="I Love Lee" />
              <span>I Love Lee · Virginia</span>
            </div>
            <div className="trip-keepsake-copy">
              <p>Your custom Lee County itinerary</p>
              <h2>{tripTitle}</h2>
              <span>{tripDateSummary}</span>
            </div>
          </div>

          <div className="trip-results-header" ref={resultsRef} tabIndex="-1">
            <div>
              <p>Your trip is ready</p>
              <h3>A plan made for {groupLabel.toLowerCase()} travel</h3>
              <span>{selectedInterestLabels.join(' · ')}</span>
            </div>
            <div className="trip-result-actions">
              <button type="button" className="trip-secondary-button" onClick={() => setStep(2)}>Edit trip</button>
              <button type="button" className="trip-secondary-button" onClick={refreshPlan}>Try another mix</button>
              <button type="button" className="trip-secondary-button" onClick={() => window.print()}>Save as PDF</button>
              <button type="button" className="trip-primary-button" onClick={saveTrip}>Save trip</button>
            </div>
          </div>

          <div className="trip-keepsake-stats" aria-label="Trip summary">
            <div><span>Travel dates</span><strong>{tripDateSummary}</strong></div>
            <div><span>Travel style</span><strong>{paceLabel}</strong></div>
            <div><span>Planned stops</span><strong>{totalStops}</strong></div>
            <div><span>Traveling as</span><strong>{groupLabel}</strong></div>
          </div>

          {saveNotice && <p className="trip-save-notice" role="status">{saveNotice}</p>}

          <div className="trip-source-summary" aria-live="polite">
            <strong>Plan sources</strong>
            <span>{tripData.events.length} matching calendar {tripData.events.length === 1 ? 'event' : 'events'}</span>
            <span>{tripData.businesses.length} approved directory {tripData.businesses.length === 1 ? 'listing' : 'listings'}</span>
            {loadedAt && <span>Refreshed {loadedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>}
          </div>

          {sourceIssues.map((issue) => (
            <p className="trip-source-warning" role="status" key={issue}>{issue}</p>
          ))}

          <div className="trip-day-list">
            {plan.days.map((day) => (
              <section className="trip-day" key={day.dateKey}>
                <div className="trip-day-heading">
                  <span>Day {day.dayNumber}</span>
                  <h3>{formatDateHeading(day.dateKey)}</h3>
                </div>
                {day.items.length ? (
                  <div className="trip-plan-list">
                    {day.items.map((item) => <PlanItem item={item} key={item.id} />)}
                  </div>
                ) : (
                  <p className="trip-empty-day">Keep this time open for travel, rest, or a spontaneous local stop.</p>
                )}
              </section>
            ))}
          </div>

          <ItineraryMap days={plan.days} />

          {plan.dining.length > 0 && (
            <section className="trip-dining" aria-labelledby="trip-dining-heading">
              <div className="trip-dining-heading">
                <div>
                  <p>Approved directory listings</p>
                  <h3 id="trip-dining-heading">Places to eat</h3>
                  <span>Keep these local options handy when plans—or appetites—change.</span>
                </div>
                <a href="/directory/">Browse the full directory</a>
              </div>
              <div className="trip-dining-grid">
                {plan.dining.map((business) => (
                  <article key={business.id}>
                    <span>Local dining</span>
                    <h4>{business.name}</h4>
                    <p>{business.description || business.address || 'An approved place to eat in Lee County.'}</p>
                    {business.address && <small>{business.address}</small>}
                    <div>
                      <a href={businessListingHref(business)}>View listing</a>
                      {businessMapHref(business) && (
                        <a href={businessMapHref(business)} target="_blank" rel="noopener noreferrer">Map</a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {plan.lodging.length > 0 && (
            <section className="trip-lodging">
              <div>
                <p>From the business directory</p>
                <h3>Places to stay</h3>
              </div>
              <div className="trip-lodging-grid">
                {plan.lodging.map((business) => (
                  <article key={business.id}>
                    <h4>{business.name}</h4>
                    <p>{business.address}</p>
                    <div>
                      <a href={businessListingHref(business)}>View listing</a>
                      {businessMapHref(business) && (
                        <a href={businessMapHref(business)} target="_blank" rel="noopener noreferrer">Map</a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          <p className="trip-disclaimer">
            This is a planning guide, not a reservation or route-optimized schedule. Confirm hours,
            event details, trail conditions, and travel times with each venue before you go.
          </p>
          </div>
        </div>
      )}
    </section>
  )
}

export default TripPlanner

