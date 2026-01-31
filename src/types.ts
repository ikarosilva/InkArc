export interface Shelf {
  id: string
  name: string
}

export interface Article {
  id: string
  title: string
  authors: string
  topic?: string
  rating?: number
  publicationDate?: string
  dateAdded: string
  inQueue: boolean
  shelfId?: string
  pdfStorageId?: string
  /** When added from New and auto-fetch failed: URL for user to get PDF manually */
  sourceUrl?: string
}

export type LibrarySortField =
  | 'dateAdded'
  | 'rating'
  | 'topic'
  | 'queue'
  | 'shelf'
  | 'authors'
  | 'publicationDate'

export interface FeedSource {
  id: string
  name: string
  url: string
  type: 'rss' | 'author' | 'citation'
}

export interface FeedItem {
  id: string
  sourceId: string
  title: string
  snippet?: string
  date: string
  link?: string
}
