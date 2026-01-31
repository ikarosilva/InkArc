import type { Article, FeedSource, FeedItem, LibrarySortField, Shelf } from './types'

const LIBRARY_KEY = 'inkarc-library'
const SHELVES_KEY = 'inkarc-shelves'
const FEED_SOURCES_KEY = 'inkarc-feed-sources'
const FEED_ITEMS_KEY = 'inkarc-feed-items'
const FEED_READ_IDS_KEY = 'inkarc-feed-read-ids'
const ARTICLE_NOTES_KEY = 'inkarc-article-notes'

const DEFAULT_QUEUE_ID = 'queue'
const DEFAULT_SHELVES: Shelf[] = [{ id: DEFAULT_QUEUE_ID, name: 'Queue' }]

function safeJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

// Library
export function getArticles(): Article[] {
  return safeJson(LIBRARY_KEY, [])
}

export function saveArticles(articles: Article[]): void {
  save(LIBRARY_KEY, articles)
}

export function getArticle(id: string): Article | undefined {
  return getArticles().find((a) => a.id === id)
}

export function addArticle(article: Omit<Article, 'id' | 'dateAdded'>): Article {
  const articles = getArticles()
  const newOne: Article = {
    ...article,
    id: crypto.randomUUID(),
    dateAdded: new Date().toISOString(),
    shelfId: article.shelfId ?? DEFAULT_QUEUE_ID,
  }
  saveArticles([...articles, newOne])
  return newOne
}

export function updateArticle(id: string, patch: Partial<Article>): void {
  const articles = getArticles().map((a) =>
    a.id === id ? { ...a, ...patch } : a
  )
  saveArticles(articles)
}

export function deleteArticle(id: string): void {
  saveArticles(getArticles().filter((a) => a.id !== id))
}

export function sortArticles(
  articles: Article[],
  field: LibrarySortField,
  shelves: Shelf[] = getShelves()
): Article[] {
  const sorted = [...articles]
  const shelfOrder = (shelfId: string) => {
    const i = shelves.findIndex((s) => s.id === (shelfId ?? DEFAULT_QUEUE_ID))
    return i >= 0 ? i : shelves.length
  }
  const shelfName = (shelfId: string) =>
    shelves.find((s) => s.id === (shelfId ?? DEFAULT_QUEUE_ID))?.name ?? 'Queue'
  sorted.sort((a, b) => {
    switch (field) {
      case 'dateAdded':
        return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()
      case 'rating':
        return (b.rating ?? 0) - (a.rating ?? 0)
      case 'topic':
        return (a.topic ?? '').localeCompare(b.topic ?? '')
      case 'queue':
        return (a.inQueue ? 1 : 0) - (b.inQueue ? 1 : 0)
      case 'shelf':
        return (
          shelfOrder(a.shelfId ?? DEFAULT_QUEUE_ID) - shelfOrder(b.shelfId ?? DEFAULT_QUEUE_ID) ||
          shelfName(a.shelfId ?? DEFAULT_QUEUE_ID).localeCompare(shelfName(b.shelfId ?? DEFAULT_QUEUE_ID))
        )
      case 'authors':
        return a.authors.localeCompare(b.authors)
      case 'publicationDate':
        return (
          new Date(b.publicationDate ?? 0).getTime() -
          new Date(a.publicationDate ?? 0).getTime()
        )
      default:
        return 0
    }
  })
  return sorted
}

// Shelves (lists of article cards; default "Queue")
export function getShelves(): Shelf[] {
  return safeJson(SHELVES_KEY, DEFAULT_SHELVES)
}

export function saveShelves(shelves: Shelf[]): void {
  save(SHELVES_KEY, shelves)
}

export function addShelf(name: string): Shelf {
  const shelves = getShelves()
  const newOne: Shelf = { id: crypto.randomUUID(), name: name.trim() || 'Shelf' }
  saveShelves([...shelves, newOne])
  return newOne
}

export function updateShelf(id: string, name: string): void {
  const shelves = getShelves().map((s) => (s.id === id ? { ...s, name: name.trim() || s.name } : s))
  saveShelves(shelves)
}

export function removeShelf(id: string): void {
  if (id === DEFAULT_QUEUE_ID) return
  const shelves = getShelves().filter((s) => s.id !== id)
  saveShelves(shelves)
}

// Feed sources (monitored feeds, authors, followed papers)
export function getFeedSources(): FeedSource[] {
  return safeJson(FEED_SOURCES_KEY, [])
}

export function saveFeedSources(sources: FeedSource[]): void {
  save(FEED_SOURCES_KEY, sources)
}

export function addFeedSource(source: Omit<FeedSource, 'id'>): FeedSource {
  const sources = getFeedSources()
  const newOne: FeedSource = { ...source, id: crypto.randomUUID() }
  saveFeedSources([...sources, newOne])
  return newOne
}

export function removeFeedSource(id: string): void {
  saveFeedSources(getFeedSources().filter((s) => s.id !== id))
}

// Feed items (results from Refresh)
export function getFeedItems(): FeedItem[] {
  return safeJson(FEED_ITEMS_KEY, [])
}

export function saveFeedItems(items: FeedItem[]): void {
  save(FEED_ITEMS_KEY, items)
}

export function addFeedItems(newItems: FeedItem[]): void {
  const existing = getFeedItems()
  const ids = new Set(existing.map((i) => i.id))
  const toAdd = newItems.filter((i) => !ids.has(i.id))
  saveFeedItems([...toAdd, ...existing].slice(0, 500))
}

// Feed item read state (hidden from Updates when read)
export function getFeedReadIds(): string[] {
  return safeJson(FEED_READ_IDS_KEY, [])
}

function saveFeedReadIds(ids: string[]): void {
  save(FEED_READ_IDS_KEY, ids)
}

export function markFeedItemRead(id: string): void {
  const ids = getFeedReadIds()
  if (ids.includes(id)) return
  saveFeedReadIds([...ids, id])
}

export function markAllFeedItemsRead(): void {
  const itemIds = getFeedItems().map((i) => i.id)
  const existing = new Set(getFeedReadIds())
  const merged = [...existing]
  for (const id of itemIds) {
    if (!existing.has(id)) {
      merged.push(id)
      existing.add(id)
    }
  }
  saveFeedReadIds(merged)
}

// Article notes (Reader notes panel, keyed by articleId)
type NotesMap = Record<string, string>

function getNotesMap(): NotesMap {
  return safeJson(ARTICLE_NOTES_KEY, {})
}

export function getArticleNotes(articleId: string): string {
  return getNotesMap()[articleId] ?? ''
}

export function setArticleNotes(articleId: string, text: string): void {
  const map = getNotesMap()
  if (text) map[articleId] = text
  else delete map[articleId]
  save(ARTICLE_NOTES_KEY, map)
}

export function getArticleIdsWithNotes(): string[] {
  return Object.keys(getNotesMap()).filter((id) => (getNotesMap()[id] ?? '').trim().length > 0)
}

/** Removes all app data from localStorage (library, shelves, feed sources, feed items, read state, notes, last-synced). */
export function factoryResetLocalStorage(): void {
  localStorage.removeItem(LIBRARY_KEY)
  localStorage.removeItem(SHELVES_KEY)
  localStorage.removeItem(FEED_SOURCES_KEY)
  localStorage.removeItem(FEED_ITEMS_KEY)
  localStorage.removeItem(FEED_READ_IDS_KEY)
  localStorage.removeItem(ARTICLE_NOTES_KEY)
  localStorage.removeItem('inkarc-last-synced')
  localStorage.removeItem('inkarc-sync-status')
}

// Sync payload: all data needed for Google Drive sync (localStorage + PDF refs; PDF blobs uploaded separately)
export type SyncPayload = {
  library: Article[]
  shelves: Shelf[]
  feedSources: FeedSource[]
  feedItems: FeedItem[]
  feedReadIds: string[]
  notes: Record<string, string>
}

export function getSyncPayload(): SyncPayload {
  return {
    library: getArticles(),
    shelves: getShelves(),
    feedSources: getFeedSources(),
    feedItems: getFeedItems(),
    feedReadIds: getFeedReadIds(),
    notes: getNotesMap(),
  }
}

export function loadSyncPayload(payload: SyncPayload): void {
  save(LIBRARY_KEY, payload.library ?? [])
  save(SHELVES_KEY, payload.shelves ?? [])
  save(FEED_SOURCES_KEY, payload.feedSources ?? [])
  save(FEED_ITEMS_KEY, payload.feedItems ?? [])
  save(FEED_READ_IDS_KEY, payload.feedReadIds ?? [])
  save(ARTICLE_NOTES_KEY, payload.notes ?? {})
}
