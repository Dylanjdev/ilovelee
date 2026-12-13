import assert from 'node:assert/strict'
import test from 'node:test'
import {
  eventCanonicalUrl,
  eventDescriptionContent,
  eventHasEnded,
  eventIdFromPath,
  eventPageMetadata,
  eventPath,
  eventSchemaEndDate,
  eventSchemaStartDate,
  formatEventSchedule,
  selectHomepageFeaturedEvent,
  sortEventsFeaturedFirst,
} from './eventDirectory.js'

const event = {
  id: '95574fbc-657a-4918-9156-e4bc6ff8ccef',
  title: 'Wilderness Road Fall Festival',
  description: 'A community celebration with music, food, and local makers.',
  start_at: '2026-11-07T23:00:00+00:00',
  end_at: '2026-11-08T01:00:00+00:00',
  all_day: false,
  location_name: 'Wilderness Road State Park',
  address: '8051 Wilderness Road Trail, Ewing, VA 24248',
  is_recurring: true,
  recurrence_text: 'Every Saturday in November',
}

test('event paths combine a readable slug with the stable event id', () => {
  const path = eventPath(event)

  assert.equal(
    path,
    '/events/wilderness-road-fall-festival--95574fbc-657a-4918-9156-e4bc6ff8ccef',
  )
  assert.equal(eventIdFromPath(`${path}/`), event.id)
  assert.equal(eventCanonicalUrl(event), `https://discoverleeva.com${path}/`)
})

test('event metadata and schedules are search-friendly', () => {
  const metadata = eventPageMetadata(event)

  assert.match(metadata.title, /Lee County, VA Event/)
  assert.match(metadata.description, /Wilderness Road State Park/)
  assert.match(metadata.description, /Every Saturday in November/)
  assert.equal(metadata.description.length <= 155, true)
  assert.match(formatEventSchedule(event), /Saturday, November 7, 2026/)
  assert.equal(eventSchemaStartDate(event), event.start_at)
  assert.equal(eventSchemaEndDate(event), event.end_at)
})

test('turns an imported flyer URL into compact event-description content', () => {
  const flyerUrl = 'https://cdn-az.allevents.in/events6/banners/flyer.webp?v=123'
  const content = eventDescriptionContent(
    `Join us for music and food. See the flyer: ${flyerUrl}`,
  )

  assert.equal(content.text, 'Join us for music and food.')
  assert.equal(content.flyerUrl, flyerUrl)
})

test('normalizes escaped flyer URLs from imported descriptions', () => {
  const content = eventDescriptionContent(
    'See the flyer: https\\://cdn-az.allevents.in/events6/banners/flyer.webp',
  )

  assert.equal(content.text, '')
  assert.equal(
    content.flyerUrl,
    'https://cdn-az.allevents.in/events6/banners/flyer.webp',
  )
})

test('all-day event schema uses date-only values', () => {
  const allDayEvent = {
    ...event,
    all_day: true,
    start_at: '2026-11-07T05:00:00+00:00',
    end_at: '2026-11-08T05:00:00+00:00',
  }

  assert.equal(eventSchemaStartDate(allDayEvent), '2026-11-07')
  assert.equal(eventSchemaEndDate(allDayEvent), '2026-11-08')
})

test('ended events remain renderable until their database record is removed', () => {
  assert.equal(eventHasEnded(event, new Date('2026-11-08T02:00:00Z')), true)
  assert.equal(eventHasEnded(event, new Date('2026-11-07T20:00:00Z')), false)
})

test('homepage promotion chooses the next approved published featured event', () => {
  const now = new Date('2026-11-01T12:00:00Z')
  const candidates = [
    {
      ...event,
      id: '00000000-0000-4000-8000-000000000001',
      title: 'Later featured event',
      start_at: '2026-11-10T18:00:00Z',
      end_at: '2026-11-10T20:00:00Z',
      is_featured: true,
      is_published: true,
      status: 'approved',
    },
    {
      ...event,
      id: '00000000-0000-4000-8000-000000000002',
      title: 'Next featured event',
      start_at: '2026-11-05T18:00:00Z',
      end_at: '2026-11-05T20:00:00Z',
      is_featured: true,
      is_published: true,
      status: 'approved',
    },
    {
      ...event,
      id: '00000000-0000-4000-8000-000000000003',
      title: 'Unpublished event',
      start_at: '2026-11-03T18:00:00Z',
      end_at: '2026-11-03T20:00:00Z',
      is_featured: true,
      is_published: false,
      status: 'approved',
    },
  ]

  assert.equal(selectHomepageFeaturedEvent(candidates, now)?.title, 'Next featured event')
})

test('homepage promotion keeps a featured event visible through its Eastern event day', () => {
  const featuredEvent = {
    ...event,
    start_at: '2026-12-12T15:00:00Z',
    end_at: '2026-12-12T17:00:00Z',
    is_featured: true,
    is_published: true,
    status: 'approved',
  }

  assert.equal(
    selectHomepageFeaturedEvent([featuredEvent], new Date('2026-12-13T04:30:00Z'))?.id,
    featuredEvent.id,
  )
  assert.equal(
    selectHomepageFeaturedEvent([featuredEvent], new Date('2026-12-13T05:01:00Z')),
    null,
  )
})

test('active featured events outrank ended events from the same day', () => {
  const now = new Date('2026-12-12T20:00:00Z')
  const endedToday = {
    ...event,
    title: 'Ended today',
    start_at: '2026-12-12T15:00:00Z',
    end_at: '2026-12-12T17:00:00Z',
    is_featured: true,
    is_published: true,
    status: 'approved',
  }
  const upcoming = {
    ...endedToday,
    id: '00000000-0000-4000-8000-000000000004',
    title: 'Still upcoming',
    start_at: '2026-12-12T23:00:00Z',
    end_at: '2026-12-13T01:00:00Z',
  }

  assert.equal(selectHomepageFeaturedEvent([endedToday, upcoming], now)?.title, 'Still upcoming')
})

test('featured events sort ahead of standard events while retaining date order', () => {
  const events = [
    { title: 'Standard first', start_at: '2026-12-12T15:00:00Z', is_featured: false },
    { title: 'Featured later', start_at: '2026-12-13T15:00:00Z', is_featured: true },
    { title: 'Featured sooner', start_at: '2026-12-12T18:00:00Z', is_featured: true },
  ]

  assert.deepEqual(
    sortEventsFeaturedFirst(events).map(({ title }) => title),
    ['Featured sooner', 'Featured later', 'Standard first'],
  )
})
