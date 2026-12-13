import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createTripPlan,
  leeLocalInputToDate,
  mergeTripDayWithAlternatives,
  replaceTripDayItem,
  upsertTripPlanItem,
  validateTripWindow,
} from './tripPlanner.js'

test('converts Lee County local time to the correct winter UTC instant', () => {
  assert.equal(
    leeLocalInputToDate('2026-12-11T15:00').toISOString(),
    '2026-12-11T20:00:00.000Z',
  )
})

test('converts Lee County local time using daylight saving time in summer', () => {
  assert.equal(
    leeLocalInputToDate('2027-07-09T15:00').toISOString(),
    '2027-07-09T19:00:00.000Z',
  )
})

test('validates trip windows', () => {
  assert.equal(validateTripWindow('2026-12-11T15:00', '2026-12-13T12:00'), '')
  assert.equal(validateTripWindow('2027-06-01T15:00', '2027-06-15T12:00'), '')
  assert.match(validateTripWindow('2026-12-13T12:00', '2026-12-11T15:00'), /after arrival/)
  assert.match(validateTripWindow('2027-06-01T15:00', '2027-07-02T16:00'), /30 nights/)
})

test('builds a full itinerary for a two-week vacation', () => {
  const plan = createTripPlan({
    arrival: '2027-06-01T15:00',
    departure: '2027-06-15T12:00',
    interests: ['outdoors', 'food'],
    pace: 'easy',
    businesses: [],
    events: [],
  })

  assert.equal(plan.days.length, 15)
})

test('builds dated days and includes matching calendar events', () => {
  const plan = createTripPlan({
    arrival: '2026-12-11T15:00',
    departure: '2026-12-13T12:00',
    interests: ['events', 'heritage'],
    pace: 'balanced',
    events: [{
      id: '1234',
      title: 'Mountain Music Night',
      start_at: '2026-12-12T23:00:00.000Z',
      all_day: false,
      location_name: 'Lee Theatre',
    }],
    businesses: [],
  })

  assert.equal(plan.days.length, 3)
  assert.ok(plan.days[1].items.some((item) => item.title === 'Mountain Music Night'))
  assert.ok(plan.days[1].items.some((item) => item.calendarEventId === '1234'))
  assert.ok(plan.days.every((day) => day.items.length <= 4))
})

test('returns approved restaurant suggestions for the dining section', () => {
  const plan = createTripPlan({
    arrival: '2026-12-11T09:00',
    departure: '2026-12-11T20:00',
    interests: ['food'],
    businesses: [
      { id: 'one', name: 'Local Table', category: 'restaurants' },
      { id: 'two', name: 'Mountain Stay', category: 'lodging' },
    ],
    events: [],
  })

  assert.deepEqual(plan.dining.map(({ name }) => name), ['Local Table'])
  assert.deepEqual(plan.lodging.map(({ name }) => name), ['Mountain Stay'])
})

test('regenerates a day while preserving locked stops', () => {
  const currentDay = {
    dateKey: '2026-12-12',
    dayNumber: 2,
    items: [
      { id: 'locked', title: 'Keep me', minute: 555, time: '9:15 AM' },
      { id: 'old', title: 'Change me', minute: 825, time: '1:45 PM' },
    ],
  }
  const candidateDay = {
    ...currentDay,
    items: [
      { id: 'new', title: 'New stop', minute: 825, time: '1:45 PM' },
      { id: 'later', title: 'Later stop', minute: 975, time: '4:15 PM' },
    ],
  }

  const regenerated = mergeTripDayWithAlternatives(currentDay, [candidateDay], ['locked'], 2)

  assert.deepEqual(regenerated.items.map(({ id }) => id), ['locked', 'new'])
})

test('replaces one stop without duplicating or conflicting with the rest of the day', () => {
  const currentDay = {
    dateKey: '2026-12-12',
    dayNumber: 2,
    items: [
      { id: 'morning', title: 'Morning', minute: 555, time: '9:15 AM' },
      { id: 'replace', title: 'Replace', minute: 825, time: '1:45 PM' },
    ],
  }
  const candidateDay = {
    ...currentDay,
    items: [
      { id: 'morning', title: 'Duplicate', minute: 555, time: '9:15 AM' },
      { id: 'conflict', title: 'Conflict', minute: 600, time: '10:00 AM' },
      { id: 'alternative', title: 'Alternative', minute: 975, time: '4:15 PM' },
    ],
  }

  const replaced = replaceTripDayItem(currentDay, 'replace', [candidateDay])

  assert.deepEqual(replaced.items.map(({ id }) => id), ['morning', 'alternative'])
})

test('edits and moves an itinerary stop to another day in time order', () => {
  const plan = {
    days: [
      {
        dateKey: '2026-12-12',
        items: [{ id: 'move-me', title: 'Original', minute: 825, time: '1:45 PM' }],
      },
      {
        dateKey: '2026-12-13',
        items: [{ id: 'evening', title: 'Evening', minute: 1080, time: '6:00 PM' }],
      },
    ],
    dining: [],
    lodging: [],
  }
  const editedItem = { id: 'move-me', title: 'My custom stop', minute: 600, time: '10:00 AM' }

  const updated = upsertTripPlanItem(plan, editedItem, '2026-12-13', '2026-12-12')

  assert.deepEqual(updated.days[0].items, [])
  assert.deepEqual(updated.days[1].items.map(({ title }) => title), ['My custom stop', 'Evening'])
})
