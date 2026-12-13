const LEE_TIME_ZONE = 'America/New_York'

export const TRIP_INTERESTS = [
  { id: 'outdoors', label: 'Outdoor adventure', hint: 'Trails, water, overlooks, and ATV routes' },
  { id: 'heritage', label: 'History & heritage', hint: 'Frontier stories, historic sites, and coal heritage' },
  { id: 'food', label: 'Local food', hint: 'Meals and treats from the business directory' },
  { id: 'shopping', label: 'Shops & artisans', hint: 'Local shops, makers, and downtown stops' },
  { id: 'family', label: 'Family time', hint: 'Flexible stops with room for all ages' },
  { id: 'events', label: 'Live events', hint: 'What is happening while you are here' },
  { id: 'scenic', label: 'Scenic & relaxed', hint: 'Mountain views and an unhurried pace' },
]

export const TRIP_PACES = [
  { id: 'easy', label: 'Take it easy', hint: 'About 3 stops per day' },
  { id: 'balanced', label: 'A little of everything', hint: 'About 4 stops per day' },
  { id: 'full', label: 'Fill the day', hint: 'Up to 5 stops per day' },
]

export const TRIP_GROUPS = [
  { id: 'solo', label: 'Solo' },
  { id: 'couple', label: 'Couple' },
  { id: 'family', label: 'Family' },
  { id: 'friends', label: 'Friends' },
]

const PLACE_CATALOG = [
  {
    id: 'cumberland-gap',
    name: 'Cumberland Gap National Historical Park',
    location: 'Ewing and the Cumberland Gap region',
    description: 'Start with mountain scenery, visitor exhibits, historic routes, and flexible trail options.',
    tags: ['outdoors', 'heritage', 'family', 'scenic'],
    durationMinutes: 150,
    href: 'https://www.nps.gov/cuga/index.htm',
  },
  {
    id: 'wilderness-road',
    name: 'Wilderness Road State Park',
    location: 'Ewing',
    description: 'Walk the Wilderness Road, explore frontier history, and check the park calendar for living-history programs.',
    tags: ['outdoors', 'heritage', 'family', 'scenic'],
    durationMinutes: 120,
    href: 'https://www.dcr.virginia.gov/state-parks/wilderness-road',
  },
  {
    id: 'sand-cave-white-rocks',
    name: 'Sand Cave and White Rocks',
    location: 'Thomas Walker Civic Park, Ewing',
    description: 'Make this the big trail day: a challenging mountain hike with one of the county’s signature overlooks.',
    tags: ['outdoors', 'scenic'],
    durationMinutes: 300,
    href: 'https://www.nps.gov/cuga/planyourvisit/maps.htm',
  },
  {
    id: 'lake-keokee',
    name: 'Lake Keokee',
    location: 'Keokee',
    description: 'Choose a relaxed lake loop, a picnic, fishing, or quiet wildlife watching around the 92-acre lake.',
    tags: ['outdoors', 'family', 'scenic'],
    durationMinutes: 120,
    href: 'https://dwr.virginia.gov/waterbody/lake-keokee/',
  },
  {
    id: 'stone-mountain',
    name: 'Stone Mountain Spearhead Trail',
    location: 'Pennington Gap',
    description: 'Plan a technical off-highway vehicle outing with mountain overlooks and designated trail loops.',
    tags: ['outdoors'],
    durationMinutes: 240,
    href: 'https://www.spearheadtrails.com/pages/stone-mountain',
  },
  {
    id: 'powell-river',
    name: 'Powell River Blueway',
    location: 'Lee County',
    description: 'Slow down beside the Powell River for paddling, fishing, wildlife, or a scenic riverside pause.',
    tags: ['outdoors', 'family', 'scenic'],
    durationMinutes: 150,
    href: 'https://www.powellriverblueway.org/',
  },
  {
    id: 'lee-theatre',
    name: 'Historic Lee Theatre',
    location: 'Pennington Gap',
    description: 'See a restored downtown landmark and check the current schedule for performances and community programs.',
    tags: ['heritage', 'family', 'events'],
    durationMinutes: 75,
    href: 'https://www.leetheatre.org/',
  },
  {
    id: 'coal-memorial',
    name: 'Lee County Coal Heritage Memorial',
    location: 'Pennington Gap',
    description: 'Pause at a meaningful local memorial honoring the people and communities shaped by the coal industry.',
    tags: ['heritage', 'family'],
    durationMinutes: 45,
    href: 'https://www.google.com/maps/search/?api=1&query=Lee+County+Coal+Heritage+Memorial',
  },
  {
    id: 'stone-face',
    name: 'Stone Face Rock',
    location: 'Pennington Gap',
    description: 'Add an easy landmark stop and a quick photo at one of Lee County’s most recognizable formations.',
    tags: ['heritage', 'family', 'scenic'],
    durationMinutes: 45,
    href: 'https://www.google.com/maps/search/?api=1&query=Stone+Face+Rock+Pennington+Gap+VA',
  },
  {
    id: 'jonesville',
    name: 'Historic Jonesville',
    location: 'Jonesville',
    description: 'Explore the county seat at an easy pace and pair historic surroundings with a local meal or shop.',
    tags: ['heritage', 'shopping', 'food', 'scenic'],
    durationMinutes: 90,
    href: 'https://www.google.com/maps/search/?api=1&query=Jonesville+Virginia',
  },
]

const paceLimits = { easy: 3, balanced: 4, full: 5 }
const MAX_TRIP_NIGHTS = 30

const leePartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: LEE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

function parseLocalInput(value) {
  const match = String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/)
  if (!match) return null

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
  }
}

function partsInLee(date) {
  const parts = Object.fromEntries(
    leePartsFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  )
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  }
}

export function leeLocalInputToDate(value) {
  const desired = parseLocalInput(value)
  if (!desired) return new Date(Number.NaN)

  const desiredAsUtc = Date.UTC(
    desired.year,
    desired.month - 1,
    desired.day,
    desired.hour,
    desired.minute,
  )
  let guess = desiredAsUtc

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const actual = partsInLee(new Date(guess))
    const actualAsUtc = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute,
    )
    guess += desiredAsUtc - actualAsUtc
  }

  return new Date(guess)
}

export function leeDateKey(date) {
  const parts = partsInLee(date)
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`
}

export function minutesFromLocalInput(value) {
  const parsed = parseLocalInput(value)
  return parsed ? parsed.hour * 60 + parsed.minute : 0
}

function dateKeysBetween(arrival, departure) {
  const first = String(arrival).slice(0, 10)
  const last = String(departure).slice(0, 10)
  const cursor = new Date(`${first}T12:00:00Z`)
  const lastDate = new Date(`${last}T12:00:00Z`)
  const keys = []

  while (cursor <= lastDate && keys.length <= MAX_TRIP_NIGHTS) {
    keys.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  return keys
}

function eventMinute(event) {
  const parts = partsInLee(new Date(event.start_at))
  return parts.hour * 60 + parts.minute
}

function formatClock(minutes) {
  const safeMinutes = Math.max(0, Math.min(minutes, 1439))
  const hour = Math.floor(safeMinutes / 60)
  const minute = safeMinutes % 60
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${String(minute).padStart(2, '0')} ${suffix}`
}

function rotate(items, amount) {
  if (!items.length) return []
  const offset = ((amount % items.length) + items.length) % items.length
  return [...items.slice(offset), ...items.slice(0, offset)]
}

function scorePlace(place, interests, groupType) {
  const interestScore = place.tags.reduce(
    (score, tag) => score + (interests.includes(tag) ? 4 : 0),
    0,
  )
  const familyScore = groupType === 'family' && place.tags.includes('family') ? 2 : 0
  return interestScore + familyScore + 1
}

function safeHttpUrl(value) {
  if (!value) return null
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

function businessHref(business) {
  return business?.slug ? `/directory/${business.slug}/` : '/directory/'
}

function businessMapsHref(business) {
  const query = [business?.name, business?.address].filter(Boolean).join(', ')
  return query
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
    : null
}

function businessItem(business, minute, mealLabel) {
  return {
    id: `business-${business.id}-${minute}`,
    minute,
    time: formatClock(minute),
    title: business.name,
    location: business.address || 'Lee County, Virginia',
    description: business.description || `${mealLabel} from an approved listing in the Lee County business directory.`,
    source: 'Directory',
    kind: 'business',
    href: businessHref(business),
    externalHref: safeHttpUrl(business.website_url) || businessMapsHref(business),
    actionLabel: 'View listing',
  }
}

function eventItem(event) {
  const minute = eventMinute(event)
  const query = [event.location_name, event.address].filter(Boolean).join(', ')
  return {
    id: `event-${event.id}`,
    minute,
    time: event.all_day ? 'All day' : formatClock(minute),
    title: event.title,
    location: [event.location_name, event.address].filter(Boolean).join(' · ') || 'Lee County, Virginia',
    description: event.description || 'A published event from the Lee County community calendar.',
    source: 'Calendar',
    kind: 'event',
    calendarEventId: event.id,
    isFeatured: Boolean(event.is_featured),
    href: event.id ? `/events/${slugify(event.title)}--${event.id}/` : '/calendar/',
    externalHref: safeHttpUrl(event.website_url) || (query
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
      : null),
    actionLabel: 'Event details',
  }
}

function placeItem(place, minute) {
  return {
    id: `place-${place.id}`,
    minute,
    time: formatClock(minute),
    title: place.name,
    location: place.location,
    description: place.description,
    source: 'Local highlight',
    kind: 'place',
    href: place.href,
    external: true,
    actionLabel: 'Plan this stop',
  }
}

function slugify(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'lee-county-event'
}

function isMinuteAvailable(items, minute, buffer = 75) {
  return items.every((item) => item.time === 'All day' || Math.abs(item.minute - minute) >= buffer)
}

function canAddTripItem(items, candidate) {
  return candidate.time === 'All day' || isMinuteAvailable(items, candidate.minute)
}

function uniqueTripItems(days) {
  const seen = new Set()

  return days.flatMap((day) => day?.items ?? []).filter((item) => {
    if (!item?.id || seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export function mergeTripDayWithAlternatives(
  currentDay,
  candidateDays,
  lockedItemIds = [],
  itemLimit = currentDay?.items?.length ?? 0,
) {
  const lockedIds = new Set(lockedItemIds)
  const currentItems = currentDay?.items ?? []
  const lockedItems = currentItems.filter((item) => lockedIds.has(item.id))
  const currentUnlockedIds = new Set(
    currentItems.filter((item) => !lockedIds.has(item.id)).map((item) => item.id),
  )
  const candidates = uniqueTripItems(candidateDays)
  const preferredCandidates = candidates.filter((item) => !currentUnlockedIds.has(item.id))
  const fallbackCandidates = [
    ...candidates.filter((item) => currentUnlockedIds.has(item.id)),
    ...currentItems.filter((item) => !lockedIds.has(item.id)),
  ]
  const nextItems = [...lockedItems]
  const maximumItems = Math.max(itemLimit, lockedItems.length)

  for (const candidate of [...preferredCandidates, ...fallbackCandidates]) {
    if (nextItems.length >= maximumItems) break
    if (nextItems.some((item) => item.id === candidate.id)) continue
    if (!canAddTripItem(nextItems, candidate)) continue
    nextItems.push(candidate)
  }

  return {
    ...currentDay,
    items: nextItems.sort((left, right) => left.minute - right.minute),
  }
}

export function replaceTripDayItem(currentDay, itemId, candidateDays) {
  const currentItems = currentDay?.items ?? []
  const itemIndex = currentItems.findIndex((item) => item.id === itemId)
  if (itemIndex < 0) return null

  const remainingItems = currentItems.filter((item) => item.id !== itemId)
  const currentIds = new Set(currentItems.map((item) => item.id))
  const replacement = uniqueTripItems(candidateDays).find((candidate) => (
    !currentIds.has(candidate.id) && canAddTripItem(remainingItems, candidate)
  ))
  if (!replacement) return null

  return {
    ...currentDay,
    items: [...remainingItems, replacement].sort((left, right) => left.minute - right.minute),
  }
}

export function upsertTripPlanItem(plan, item, targetDateKey, sourceDateKey = null) {
  if (!plan?.days?.some((day) => day.dateKey === targetDateKey)) return plan

  return {
    ...plan,
    days: plan.days.map((day) => {
      let items = day.items

      if (sourceDateKey && day.dateKey === sourceDateKey) {
        items = items.filter((currentItem) => currentItem.id !== item.id)
      }

      if (day.dateKey === targetDateKey) {
        items = [
          ...items.filter((currentItem) => currentItem.id !== item.id),
          item,
        ].sort((left, right) => left.minute - right.minute)
      }

      return items === day.items ? day : { ...day, items }
    }),
  }
}

export function validateTripWindow(arrival, departure) {
  const start = leeLocalInputToDate(arrival)
  const end = leeLocalInputToDate(departure)

  if (Number.isNaN(start.valueOf()) || Number.isNaN(end.valueOf())) {
    return 'Choose both an arrival and departure date and time.'
  }
  if (end <= start) return 'Departure needs to be after arrival.'

  const durationHours = (end - start) / 36e5
  if (durationHours < 3) return 'Give yourself at least three hours to explore Lee County.'
  const arrivalDay = Date.parse(`${String(arrival).slice(0, 10)}T00:00:00Z`)
  const departureDay = Date.parse(`${String(departure).slice(0, 10)}T00:00:00Z`)
  const tripNights = (departureDay - arrivalDay) / 864e5
  if (tripNights > MAX_TRIP_NIGHTS) {
    return `For now, build a trip of ${MAX_TRIP_NIGHTS} nights or less.`
  }
  return ''
}

export function createTripPlan({
  arrival,
  departure,
  interests,
  pace = 'balanced',
  groupType = 'couple',
  businesses = [],
  events = [],
  variation = 0,
}) {
  const dateKeys = dateKeysBetween(arrival, departure)
  const firstKey = dateKeys[0]
  const lastKey = dateKeys.at(-1)
  const arrivalMinute = minutesFromLocalInput(arrival)
  const departureMinute = minutesFromLocalInput(departure)
  const itemLimit = paceLimits[pace] ?? paceLimits.balanced
  const selectedInterests = interests.length ? interests : TRIP_INTERESTS.map(({ id }) => id)

  const rankedPlaces = PLACE_CATALOG
    .map((place, index) => ({ place, index, score: scorePlace(place, selectedInterests, groupType) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ place }) => place)
  const placeQueue = rotate(rankedPlaces, variation)

  const restaurants = rotate(
    businesses.filter((business) => business.category === 'restaurants'),
    variation,
  )
  const shops = rotate(
    businesses.filter((business) => ['shops', 'groceries', 'other'].includes(business.category)),
    variation,
  )
  let placeIndex = 0
  let restaurantIndex = 0
  let shopIndex = 0

  const days = dateKeys.map((dateKey, dayIndex) => {
    const windowStart = dateKey === firstKey ? arrivalMinute : 8 * 60 + 30
    const windowEnd = dateKey === lastKey ? departureMinute : 20 * 60 + 30
    const items = events
      .filter((event) => event?.start_at && leeDateKey(new Date(event.start_at)) === dateKey)
      .filter((event) => event.all_day || (eventMinute(event) >= windowStart && eventMinute(event) <= windowEnd))
      .map(eventItem)

    const eventLimit = selectedInterests.includes('events') ? 2 : 1
    items.splice(eventLimit)

    const addBusinessAt = (minute, pool, typeLabel, indexGetter, indexSetter) => {
      if (
        items.length >= itemLimit ||
        minute < windowStart ||
        minute > windowEnd ||
        !isMinuteAvailable(items, minute)
      ) return
      const index = indexGetter()
      const business = pool[index % Math.max(pool.length, 1)]
      if (!business) return
      items.push(businessItem(business, minute, typeLabel))
      indexSetter(index + 1)
    }

    if (selectedInterests.includes('food') || restaurants.length) {
      addBusinessAt(12 * 60 + 15, restaurants, 'A local lunch stop', () => restaurantIndex, (value) => { restaurantIndex = value })
      if (itemLimit >= 5 || windowStart >= 12 * 60) {
        addBusinessAt(18 * 60, restaurants, 'A local dinner stop', () => restaurantIndex, (value) => { restaurantIndex = value })
      }
    }

    if (selectedInterests.includes('shopping')) {
      addBusinessAt(15 * 60 + 30, shops, 'A local shopping stop', () => shopIndex, (value) => { shopIndex = value })
    }

    const preferredSlots = [9 * 60 + 15, 13 * 60 + 45, 16 * 60 + 15, 19 * 60]
    for (const minute of preferredSlots) {
      if (items.length >= itemLimit) break
      if (minute < windowStart || minute > windowEnd || !isMinuteAvailable(items, minute)) continue

      let candidate
      for (let attempt = 0; attempt < placeQueue.length; attempt += 1) {
        const place = placeQueue[(placeIndex + attempt) % placeQueue.length]
        if (!items.some((item) => item.id === `place-${place.id}`)) {
          candidate = place
          placeIndex += attempt + 1
          break
        }
      }
      if (candidate) items.push(placeItem(candidate, minute))
    }

    return {
      dateKey,
      dayNumber: dayIndex + 1,
      items: items.sort((a, b) => a.minute - b.minute).slice(0, itemLimit),
    }
  })

  const lodging = rotate(
    businesses.filter((business) => business.category === 'lodging'),
    variation,
  ).slice(0, 3)

  const dining = rotate(
    businesses.filter((business) => business.category === 'restaurants'),
    variation,
  ).slice(0, 6)

  return { days, dining, lodging }
}

