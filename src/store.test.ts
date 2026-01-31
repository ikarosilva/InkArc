import { describe, it, expect, beforeEach, vi } from 'vitest'

const storage: Record<string, string> = {}
const localStorageMock = {
  getItem: (key: string) => storage[key] ?? null,
  setItem: (key: string, value: string) => { storage[key] = value },
  removeItem: (key: string) => { delete storage[key] },
  clear: () => { for (const k of Object.keys(storage)) delete storage[k] },
  get length() { return Object.keys(storage).length },
  key: () => null,
}
vi.stubGlobal('localStorage', localStorageMock)

import {
  getFeedItems,
  addFeedItems,
  getFeedReadIds,
  markFeedItemRead,
  markAllFeedItemsRead,
  getSyncPayload,
  loadSyncPayload,
  getArticles,
  getShelves,
  getFeedSources,
} from './store'

const FEED_ITEMS_KEY = 'inkarc-feed-items'
const FEED_READ_IDS_KEY = 'inkarc-feed-read-ids'

describe('Feed Refresh', () => {
  beforeEach(() => {
    localStorage.removeItem(FEED_ITEMS_KEY)
    localStorage.removeItem(FEED_READ_IDS_KEY)
  })

  it('addFeedItems adds the mock placeholder and getFeedItems returns it', () => {
    expect(getFeedItems()).toEqual([])

    const mockItems = [
      {
        id: 'mock-placeholder',
        sourceId: 'mock',
        title: 'Sample feed item (Refresh not connected)',
        snippet: 'Configure Channels to add RSS feeds, authors, and citation tracking.',
        date: new Date().toISOString(),
      },
    ]
    addFeedItems(mockItems)

    const items = getFeedItems()
    expect(items).toHaveLength(1)
    expect(items[0].id).toBe('mock-placeholder')
    expect(items[0].title).toBe('Sample feed item (Refresh not connected)')
  })

  it('addFeedItems does not add duplicate when same id already exists', () => {
    const mockItems = [
      {
        id: 'mock-placeholder',
        sourceId: 'mock',
        title: 'Sample feed item (Refresh not connected)',
        snippet: 'Configure Channels to add RSS feeds.',
        date: new Date().toISOString(),
      },
    ]
    addFeedItems(mockItems)
    addFeedItems(mockItems)
    addFeedItems(mockItems)
    expect(getFeedItems()).toHaveLength(1)
  })

  it('markFeedItemRead and getFeedReadIds hide item from unread list', () => {
    const mockItems = [
      { id: 'item-1', sourceId: 'mock', title: 'Item 1', date: new Date().toISOString() },
    ]
    addFeedItems(mockItems)
    expect(getFeedReadIds()).toEqual([])

    markFeedItemRead('item-1')
    expect(getFeedReadIds()).toContain('item-1')

    const items = getFeedItems()
    const readIds = new Set(getFeedReadIds())
    const unread = items.filter((i) => !readIds.has(i.id))
    expect(unread).toHaveLength(0)
  })

  it('markAllFeedItemsRead marks all current items as read', () => {
    const mockItems = [
      { id: 'a', sourceId: 'mock', title: 'A', date: new Date().toISOString() },
      { id: 'b', sourceId: 'mock', title: 'B', date: new Date().toISOString() },
    ]
    addFeedItems(mockItems)
    markAllFeedItemsRead()
    expect(getFeedReadIds()).toContain('a')
    expect(getFeedReadIds()).toContain('b')
  })
})

describe('Sync payload', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('getSyncPayload returns library, shelves, feedSources, feedItems, feedReadIds, notes', () => {
    const payload = getSyncPayload()
    expect(payload).toHaveProperty('library')
    expect(payload).toHaveProperty('shelves')
    expect(payload).toHaveProperty('feedSources')
    expect(payload).toHaveProperty('feedItems')
    expect(payload).toHaveProperty('feedReadIds')
    expect(payload).toHaveProperty('notes')
    expect(Array.isArray(payload.library)).toBe(true)
    expect(Array.isArray(payload.shelves)).toBe(true)
    expect(Array.isArray(payload.feedSources)).toBe(true)
    expect(Array.isArray(payload.feedItems)).toBe(true)
    expect(Array.isArray(payload.feedReadIds)).toBe(true)
    expect(typeof payload.notes).toBe('object')
  })

  it('loadSyncPayload overwrites local data', () => {
    addFeedItems([{ id: 'x', sourceId: 's', title: 'X', date: new Date().toISOString() }])
    expect(getFeedItems()).toHaveLength(1)

    loadSyncPayload({
      library: [],
      shelves: [{ id: 'queue', name: 'Queue' }],
      feedSources: [],
      feedItems: [],
      feedReadIds: [],
      notes: {},
    })
    expect(getArticles()).toEqual([])
    expect(getFeedItems()).toEqual([])
    expect(getFeedReadIds()).toEqual([])
    expect(getShelves()).toHaveLength(1)
    expect(getFeedSources()).toEqual([])
  })
})
