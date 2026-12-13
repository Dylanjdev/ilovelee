import { useRef, useState } from 'react'
import logo from '../assets/ilovelee.webp'
import whiteRocks from '../assets/whiterock.webp'
import { assignBusinessSlugs } from '../lib/businessDirectory'
import { eventPath } from '../lib/eventDirectory'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import EventDescription from './EventDescription'
import {
  createTripPlan,
  leeDateKey,
  leeLocalInputToDate,
  mergeTripDayWithAlternatives,
  replaceTripDayItem,
  TRIP_GROUPS,
  TRIP_INTERESTS,
  TRIP_PACES,
  upsertTripPlanItem,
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
  'is_featured',
].join(',')

const SAVED_TRIP_KEY = 'discoverleeva:saved-trip:v1'
const TRIP_STOP_LIMITS = { easy: 3, balanced: 4, full: 5 }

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

const tripTimeFormatter = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
})

const leeEventTimePartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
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

function minuteToInput(minute = 9 * 60) {
  const normalizedMinute = Number.isFinite(minute) ? minute : 9 * 60
  return `${String(Math.floor(normalizedMinute / 60)).padStart(2, '0')}:${String(normalizedMinute % 60).padStart(2, '0')}`
}

function inputToMinute(value) {
  const [hour, minute] = String(value).split(':').map(Number)
  return (hour * 60) + minute
}

function formatTripMinute(minute) {
  return tripTimeFormatter.format(new Date(Date.UTC(2026, 0, 1, 0, minute)))
}

function eventMinuteInLee(event) {
  const parts = Object.fromEntries(
    leeEventTimePartsFormatter.formatToParts(new Date(event.start_at))
      .map((part) => [part.type, part.value]),
  )
  return (Number(parts.hour) * 60) + Number(parts.minute)
}

function eventMatchesTripDay(event, dateKey) {
  if (!event?.start_at) return false
  const startKey = leeDateKey(new Date(event.start_at))
  const endKey = leeDateKey(new Date(event.end_at || event.start_at))
  return dateKey >= startKey && dateKey <= endKey
}

function eventLocation(event) {
  return [event.location_name, event.address].filter(Boolean).join(' · ') || 'Lee County, Virginia'
}

function safeOptionalUrl(value) {
  const trimmedValue = String(value ?? '').trim()
  if (!trimmedValue) return ''

  try {
    const url = new URL(trimmedValue)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

function customTripItemId() {
  return `custom-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`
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

function tripItemKey(dateKey, itemId) {
  return `${dateKey}:${itemId}`
}

function lockedItemIdsForDay(lockedStops, dateKey) {
  const prefix = `${dateKey}:`
  return lockedStops
    .filter((key) => key.startsWith(prefix))
    .map((key) => key.slice(prefix.length))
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

function TripItemEditor({ item, dateKey, days, events = [], onCancel, onSave, submitLabel = 'Save changes' }) {
  const [draft, setDraft] = useState(() => ({
    title: item.title ?? '',
    location: item.location ?? '',
    description: item.description ?? '',
    externalHref: item.externalHref ?? '',
    allDay: item.time === 'All day',
    time: minuteToInput(item.minute),
    targetDateKey: dateKey,
    selectedEventId: item.calendarEventId ?? '',
  }))
  const [editorError, setEditorError] = useState('')
  const eventsForDay = events.filter((event) => eventMatchesTripDay(event, draft.targetDateKey))

  const updateDraft = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  const selectCalendarEvent = (eventId) => {
    if (!eventId) {
      updateDraft('selectedEventId', '')
      return
    }

    const calendarEvent = events.find((event) => event.id === eventId)
    if (!calendarEvent) return
    const minute = calendarEvent.all_day ? 0 : eventMinuteInLee(calendarEvent)
    const location = eventLocation(calendarEvent)
    const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`

    setDraft((current) => ({
      ...current,
      selectedEventId: eventId,
      title: calendarEvent.title,
      location,
      description: calendarEvent.description ?? '',
      externalHref: calendarEvent.website_url || mapLink,
      allDay: Boolean(calendarEvent.all_day),
      time: minuteToInput(minute),
    }))
    setEditorError('')
  }

  const saveItem = (event) => {
    event.preventDefault()
    const externalHref = safeOptionalUrl(draft.externalHref)
    if (externalHref === null) {
      setEditorError('Enter a full website address beginning with http:// or https://.')
      return
    }

    const minute = draft.allDay ? 0 : inputToMinute(draft.time)
    const selectedEvent = events.find((event) => event.id === draft.selectedEventId)
    onSave({
      ...item,
      ...(selectedEvent ? {
        source: 'Calendar',
        kind: 'event',
        calendarEventId: selectedEvent.id,
        isFeatured: Boolean(selectedEvent.is_featured),
        href: `${eventPath(selectedEvent)}/`,
        external: false,
        actionLabel: 'Event details',
      } : item.calendarEventId && !draft.selectedEventId ? {
        source: 'Custom stop',
        kind: 'custom',
        calendarEventId: null,
        isFeatured: false,
        href: null,
        external: false,
        actionLabel: 'View details',
      } : {}),
      title: draft.title.trim(),
      location: draft.location.trim() || 'Lee County, Virginia',
      description: draft.description.trim(),
      externalHref: externalHref || null,
      minute,
      time: draft.allDay ? 'All day' : formatTripMinute(minute),
    }, draft.targetDateKey)
  }

  return (
    <form className="trip-item-editor" onSubmit={saveItem}>
      <div className="trip-item-editor-heading">
        <div>
          <span>{item.title ? 'Edit stop' : 'Add a stop'}</span>
          <h4>{item.title || 'What would you like to add?'}</h4>
          <p>Change only what you need, then choose “{submitLabel}.”</p>
        </div>
      </div>

      <section className="trip-item-editor-section">
        <div className="trip-item-editor-section-heading">
          <strong>When</strong>
          <span>Choose the day and time for this stop.</span>
        </div>
        <div className="trip-item-editor-grid">
          <label>
            <span>Day</span>
            <select
              value={draft.targetDateKey}
              onChange={(event) => setDraft((current) => ({
                ...current,
                targetDateKey: event.target.value,
                selectedEventId: '',
              }))}
            >
              {days.map((day) => (
                <option value={day.dateKey} key={day.dateKey}>
                  Day {day.dayNumber} · {formatDateHeading(day.dateKey)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Time</span>
            <input
              type="time"
              value={draft.time}
              disabled={draft.allDay}
              onChange={(event) => updateDraft('time', event.target.value)}
              required={!draft.allDay}
            />
          </label>
          <label className="trip-item-all-day">
            <input
              type="checkbox"
              checked={draft.allDay}
              onChange={(event) => updateDraft('allDay', event.target.checked)}
            />
            <span>This takes all day</span>
          </label>
        </div>
      </section>

      {eventsForDay.length > 0 && (
        <section className="trip-item-editor-section trip-event-picker">
          <div className="trip-item-editor-section-heading">
            <strong>Want to attend an event?</strong>
            <span>Pick one and we’ll fill in its information for you.</span>
          </div>
          <label>
            <span className="trip-editor-field-label">Calendar event <small>(optional)</small></span>
            <select
              value={draft.selectedEventId}
              onChange={(event) => selectCalendarEvent(event.target.value)}
            >
              <option value="">No event—use my own stop</option>
              {eventsForDay.map((calendarEvent) => {
                const eventTime = calendarEvent.all_day
                  ? 'All day'
                  : formatTripMinute(eventMinuteInLee(calendarEvent))
                return (
                  <option value={calendarEvent.id} key={calendarEvent.id}>
                    {calendarEvent.is_featured ? '★ Featured · ' : ''}{eventTime} · {calendarEvent.title}
                  </option>
                )
              })}
            </select>
          </label>
        </section>
      )}

      <section className="trip-item-editor-section">
        <div className="trip-item-editor-section-heading">
          <strong>Stop details</strong>
          <span>You can change event information too.</span>
        </div>
        <div className="trip-item-editor-grid">
          <label className="trip-item-editor-wide">
            <span>Name</span>
            <input
              type="text"
              value={draft.title}
              onChange={(event) => updateDraft('title', event.target.value)}
              required
              autoFocus={!item.title}
            />
          </label>
          <label className="trip-item-editor-wide">
            <span>Place or address</span>
            <input
              type="text"
              value={draft.location}
              onChange={(event) => updateDraft('location', event.target.value)}
              placeholder="Business, park, street address, or town"
            />
          </label>
        </div>
      </section>

      <details className="trip-item-editor-more">
        <summary>More details <span>Notes and website</span></summary>
        <div className="trip-item-editor-grid">
          <label className="trip-item-editor-wide">
            <span>Notes or description</span>
            <textarea
              value={draft.description}
              onChange={(event) => updateDraft('description', event.target.value)}
              placeholder="Add reservation notes, plans, or anything you want to remember."
            />
          </label>
          <label className="trip-item-editor-wide">
            <span>Website or map link <small>(optional)</small></span>
            <input
              type="url"
              value={draft.externalHref}
              onChange={(event) => updateDraft('externalHref', event.target.value)}
              placeholder="https://example.com"
            />
          </label>
        </div>
      </details>
      {editorError && <p className="trip-item-editor-error" role="alert">{editorError}</p>}
      <div className="trip-item-editor-actions">
        <button type="submit">{submitLabel}</button>
        <button type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function PlanItem({ item, dateKey, days, events, locked, onSave, onToggleLock, onReplace, onRemove }) {
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <article className="trip-plan-item is-editing">
        <TripItemEditor
          item={item}
          dateKey={dateKey}
          days={days}
          events={events}
          onCancel={() => setEditing(false)}
          onSave={(nextItem, targetDateKey) => {
            onSave(nextItem, targetDateKey)
            setEditing(false)
          }}
        />
      </article>
    )
  }

  return (
    <article className={`trip-plan-item${locked ? ' is-locked' : ''}`}>
      <div className="trip-plan-time">
        <span>{item.time}</span>
        <small>{item.source}</small>
      </div>
      <div className="trip-plan-copy">
        <div className="trip-plan-title-row">
          <h4>{item.title}</h4>
          {locked && <span className="trip-locked-badge">Kept during refresh</span>}
        </div>
        <p className="trip-plan-location">{item.location}</p>
        <EventDescription description={item.description} />
        {(item.href || item.externalHref) && (
          <div className="trip-plan-links">
            {item.href && (
              <a
                href={item.href}
                {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                {item.actionLabel || 'View details'}
              </a>
            )}
            {item.externalHref && (
              <a href={item.externalHref} target="_blank" rel="noopener noreferrer">
                Website or map
              </a>
            )}
          </div>
        )}
        <div className="trip-plan-controls">
          <button type="button" className="trip-edit-stop" onClick={() => setEditing(true)}>
            Edit stop
          </button>
          <details className="trip-stop-more-actions">
            <summary>Other actions</summary>
            <div>
              <button type="button" onClick={onToggleLock}>
                {locked ? 'Allow refresh to change this' : 'Keep this during refresh'}
              </button>
              <button type="button" onClick={onReplace}>Swap for another suggestion</button>
              <button type="button" className="trip-remove-stop" onClick={onRemove}>Remove from trip</button>
            </div>
          </details>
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
  const mappedDays = days.map((day) => ({
    ...day,
    stops: day.items
      .filter((item) => item.location)
      .map((item) => ({
        ...item,
        mapId: `${day.dateKey}-${item.id}`,
        mapQuery: `${item.title}, ${item.location}`,
      })),
  })).filter((day) => day.stops.length > 0)
  const [selectedDayKey, setSelectedDayKey] = useState(mappedDays[0]?.dateKey ?? '')
  const [selectedStopId, setSelectedStopId] = useState(mappedDays[0]?.stops[0]?.mapId ?? '')
  const selectedDay = mappedDays.find((day) => day.dateKey === selectedDayKey) ?? mappedDays[0]
  const stops = selectedDay?.stops ?? []
  const selectedStop = stops.find((stop) => stop.mapId === selectedStopId) ?? stops[0]

  if (!selectedStop) return null

  const routeUrl = stops.length > 1
    ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(stops[0].mapQuery)}&destination=${encodeURIComponent(stops.at(-1).mapQuery)}&waypoints=${encodeURIComponent(stops.slice(1, -1).map(({ mapQuery }) => mapQuery).join('|'))}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedStop.mapQuery)}`
  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(selectedStop.mapQuery)}&output=embed`

  return (
    <section className="trip-map" aria-labelledby="trip-map-heading">
      <div className="trip-map-heading">
        <div>
          <p>See the plan on the map</p>
          <h3 id="trip-map-heading">Explore Day {selectedDay.dayNumber}</h3>
          <span>Select a day and stop, or open that day&apos;s route for driving directions.</span>
        </div>
        <a href={routeUrl} target="_blank" rel="noopener noreferrer">Open Day {selectedDay.dayNumber} route</a>
      </div>
      {mappedDays.length > 1 && (
        <div className="trip-map-days" role="group" aria-label="Choose itinerary day">
          {mappedDays.map((day) => (
            <button
              type="button"
              className={day.dateKey === selectedDay.dateKey ? 'selected' : undefined}
              aria-pressed={day.dateKey === selectedDay.dateKey}
              onClick={() => {
                setSelectedDayKey(day.dateKey)
                setSelectedStopId(day.stops[0]?.mapId ?? '')
              }}
              key={day.dateKey}
            >
              Day {day.dayNumber} <span>{formatDateHeading(day.dateKey)}</span>
            </button>
          ))}
        </div>
      )}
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
                <small>{stop.time} · {stop.location}</small>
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
  const [lockedStops, setLockedStops] = useState([])
  const [customTripTitle, setCustomTripTitle] = useState('')
  const [addingStop, setAddingStop] = useState(null)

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
    setLockedStops([])
    setCustomTripTitle(tripTitleFor(interests))
    setAddingStop(null)
    setSaveNotice('')
    setStep(3)
    setLoading(false)
    window.setTimeout(() => resultsRef.current?.focus(), 0)
  }

  const refreshPlan = () => {
    const nextVariation = variation + 1
    const candidatePlan = createTripPlan({
      arrival,
      departure,
      interests,
      pace,
      groupType,
      businesses: tripData.businesses,
      events: tripData.events,
      variation: nextVariation,
    })
    const nextPlan = lockedStops.length && plan ? {
      ...candidatePlan,
      days: plan.days.map((currentDay) => {
        const candidateDay = candidatePlan.days.find((day) => day.dateKey === currentDay.dateKey)
        return mergeTripDayWithAlternatives(
          currentDay,
          candidateDay ? [candidateDay] : [],
          lockedItemIdsForDay(lockedStops, currentDay.dateKey),
          TRIP_STOP_LIMITS[pace] ?? TRIP_STOP_LIMITS.balanced,
        )
      }),
    } : candidatePlan

    setVariation(nextVariation)
    setPlan(nextPlan)
    setSaveNotice(
      lockedStops.length
        ? 'A new mix is ready, and your locked stops stayed in place.'
        : 'A new mix is ready. Save it when it feels right.',
    )
  }

  const candidateDaysFor = (dateKey, firstVariation, count = 6) => Array.from(
    { length: count },
    (_, index) => createTripPlan({
      arrival,
      departure,
      interests,
      pace,
      groupType,
      businesses: tripData.businesses,
      events: tripData.events,
      variation: firstVariation + index,
    }).days.find((day) => day.dateKey === dateKey),
  ).filter(Boolean)

  const regenerateDay = (dateKey) => {
    if (!plan) return
    const currentDay = plan.days.find((day) => day.dateKey === dateKey)
    if (!currentDay) return

    const firstVariation = variation + 1
    const candidateDays = candidateDaysFor(dateKey, firstVariation)
    const nextDay = mergeTripDayWithAlternatives(
      currentDay,
      candidateDays,
      lockedItemIdsForDay(lockedStops, dateKey),
      TRIP_STOP_LIMITS[pace] ?? TRIP_STOP_LIMITS.balanced,
    )

    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => day.dateKey === dateKey ? nextDay : day),
    }))
    setVariation(firstVariation + candidateDays.length - 1)
    setSaveNotice(`Day ${currentDay.dayNumber} was refreshed. Kept stops stayed in place.`)
  }

  const replaceStop = (dateKey, itemId) => {
    if (!plan) return
    const currentDay = plan.days.find((day) => day.dateKey === dateKey)
    if (!currentDay) return

    const firstVariation = variation + 1
    const candidateDays = candidateDaysFor(dateKey, firstVariation, 8)
    const nextDay = replaceTripDayItem(currentDay, itemId, candidateDays)
    if (!nextDay) {
      setSaveNotice('No different stop fits that time yet. Try “Refresh this day” instead.')
      return
    }

    setPlan((current) => ({
      ...current,
      days: current.days.map((day) => day.dateKey === dateKey ? nextDay : day),
    }))
    setLockedStops((current) => current.filter((key) => key !== tripItemKey(dateKey, itemId)))
    setVariation(firstVariation + candidateDays.length - 1)
    setSaveNotice('That stop was replaced with another option that fits the day.')
  }

  const removeStop = (dateKey, itemId) => {
    setPlan((current) => current ? ({
      ...current,
      days: current.days.map((day) => day.dateKey === dateKey ? {
        ...day,
        items: day.items.filter((item) => item.id !== itemId),
      } : day),
    }) : current)
    setLockedStops((current) => current.filter((key) => key !== tripItemKey(dateKey, itemId)))
    setSaveNotice('Stop removed. Use “Refresh this day” if you want another suggestion.')
  }

  const saveEditedStop = (sourceDateKey, nextItem, targetDateKey) => {
    setPlan((current) => upsertTripPlanItem(current, nextItem, targetDateKey, sourceDateKey))
    setLockedStops((current) => {
      const sourceKey = tripItemKey(sourceDateKey, nextItem.id)
      const targetKey = tripItemKey(targetDateKey, nextItem.id)
      return [
        ...current.filter((key) => key !== sourceKey && key !== targetKey),
        targetKey,
      ]
    })
    setSaveNotice(
      sourceDateKey === targetDateKey
        ? 'Stop details updated and locked to protect your changes.'
        : 'Stop updated, moved to another day, and locked to protect your changes.',
    )
  }

  const startAddingStop = (dateKey) => {
    const day = plan?.days.find((candidateDay) => candidateDay.dateKey === dateKey)
    const lastMinute = day?.items.at(-1)?.minute ?? 8 * 60 + 30
    const minute = Math.min(lastMinute + 90, 20 * 60)

    setAddingStop({
      dateKey,
      item: {
        id: customTripItemId(),
        minute,
        time: formatTripMinute(minute),
        title: '',
        location: '',
        description: '',
        source: 'Custom stop',
        kind: 'custom',
        href: null,
        externalHref: null,
        actionLabel: 'View details',
      },
    })
  }

  const saveCustomStop = (item, targetDateKey) => {
    setPlan((current) => upsertTripPlanItem(current, item, targetDateKey))
    setLockedStops((current) => [...current, tripItemKey(targetDateKey, item.id)])
    setAddingStop(null)
    setSaveNotice('Your custom stop was added and locked to protect it during remixes.')
  }

  const toggleStopLock = (dateKey, itemId) => {
    const key = tripItemKey(dateKey, itemId)
    setLockedStops((current) => (
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key]
    ))
    setSaveNotice(
      lockedStops.includes(key)
        ? 'This stop can now change when you refresh suggestions.'
        : 'This stop will stay when you refresh suggestions.',
    )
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
      lockedStops,
      tripTitle: customTripTitle.trim() || tripTitleFor(interests),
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
    setLockedStops(savedTrip.lockedStops ?? [])
    setCustomTripTitle(savedTrip.tripTitle ?? tripTitleFor(savedTrip.interests ?? []))
    setAddingStop(null)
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
  const displayTripTitle = customTripTitle.trim() || tripTitle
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
            <h3>{savedTrip.tripTitle ?? tripTitleFor(savedTrip.interests ?? [])}</h3>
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
            tripTitle={displayTripTitle}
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
              <h2>{displayTripTitle}</h2>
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
              <button type="button" className="trip-secondary-button" onClick={refreshPlan}>Refresh suggestions</button>
              <button type="button" className="trip-secondary-button" onClick={() => window.print()}>Save as PDF</button>
              <button type="button" className="trip-primary-button" onClick={saveTrip}>Save trip</button>
            </div>
          </div>

          <label className="trip-title-editor">
            <span>Trip name</span>
            <input
              type="text"
              value={customTripTitle}
              maxLength="90"
              onChange={(event) => setCustomTripTitle(event.target.value)}
              aria-label="Customize trip name"
            />
          </label>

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

          <div className="trip-edit-help">
            <div>
              <strong>Make the plan yours</strong>
              <span>Choose “Edit stop” to change its event, day, time, name, or address.</span>
            </div>
            <span>Edited and custom stops are kept when suggestions refresh.</span>
          </div>

          <div className="trip-day-list">
            {plan.days.map((day) => (
              <section className="trip-day" key={day.dateKey}>
                <div className="trip-day-heading">
                  <div>
                    <span>Day {day.dayNumber}</span>
                    <h3>{formatDateHeading(day.dateKey)}</h3>
                  </div>
                  <div className="trip-day-heading-actions">
                    <button type="button" onClick={() => startAddingStop(day.dateKey)}>
                      Add a stop
                    </button>
                    <button type="button" onClick={() => regenerateDay(day.dateKey)}>
                      Refresh this day
                    </button>
                  </div>
                </div>
                {day.items.length ? (
                  <div className="trip-plan-list">
                    {day.items.map((item) => {
                      const key = tripItemKey(day.dateKey, item.id)
                      return (
                        <PlanItem
                          item={item}
                          dateKey={day.dateKey}
                          days={plan.days}
                          events={tripData.events}
                          locked={lockedStops.includes(key)}
                          key={item.id}
                          onSave={(nextItem, targetDateKey) => saveEditedStop(day.dateKey, nextItem, targetDateKey)}
                          onToggleLock={() => toggleStopLock(day.dateKey, item.id)}
                          onReplace={() => replaceStop(day.dateKey, item.id)}
                          onRemove={() => removeStop(day.dateKey, item.id)}
                        />
                      )
                    })}
                  </div>
                ) : (
                  <p className="trip-empty-day">Keep this time open for travel, rest, or a spontaneous local stop.</p>
                )}
                {addingStop?.dateKey === day.dateKey && (
                  <div className="trip-add-stop-editor">
                    <TripItemEditor
                      item={addingStop.item}
                      dateKey={day.dateKey}
                      days={plan.days}
                      events={tripData.events}
                      submitLabel="Add stop"
                      onCancel={() => setAddingStop(null)}
                      onSave={saveCustomStop}
                    />
                  </div>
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

