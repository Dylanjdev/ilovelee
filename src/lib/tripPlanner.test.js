import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createTripPlan,
  leeLocalInputToDate,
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
