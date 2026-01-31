/**
 * Fetch an RSS or Atom feed URL and return FeedItem[].
 * Tries direct fetch first; on CORS/network failure, retries via a CORS proxy.
 */
import type { FeedItem } from '../types'

const CORS_PROXY = 'https://corsproxy.io/?'

function stableId(sourceId: string, link: string | null, title: string, date: string): string {
  const key = link || `${title}|${date}`
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i)
    hash = (hash << 5) - hash + c
    hash |= 0
  }
  return `${sourceId}-${Math.abs(hash).toString(36)}`
}

function text(el: Element | null): string {
  return el?.textContent?.trim() ?? ''
}

function attr(el: Element | null, name: string): string {
  return el?.getAttribute(name)?.trim() ?? ''
}

async function fetchXml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { method: 'GET', mode: 'cors' })
    if (res.ok) return await res.text()
  } catch {
    // CORS or network error
  }
  try {
    const proxyUrl = CORS_PROXY + encodeURIComponent(url)
    const res = await fetch(proxyUrl, { method: 'GET', mode: 'cors' })
    if (res.ok) return await res.text()
  } catch {
    // proxy failed
  }
  return null
}

export async function fetchFeedItems(url: string, sourceId: string): Promise<FeedItem[]> {
  const xmlText = await fetchXml(url)
  if (!xmlText) return []
  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlText, 'text/xml')
  const items: FeedItem[] = []

  const rssItems = doc.querySelectorAll('item')
  if (rssItems.length > 0) {
    rssItems.forEach((el) => {
      const title = text(el.querySelector('title'))
      const linkEl = el.querySelector('link')
      const link = text(linkEl) || attr(linkEl, 'href') || text(el.querySelector('guid')) || ''
      const snippet = text(el.querySelector('description'))
      const date = text(el.querySelector('pubDate')) || text(el.querySelector('date')) || new Date().toISOString()
      if (!title) return
      const id = stableId(sourceId, link || null, title, date)
      items.push({ id, sourceId, title, snippet: snippet || undefined, date, link: link || undefined })
    })
    return items
  }

  const atomEntries = doc.querySelectorAll('entry')
  atomEntries.forEach((el) => {
    const title = text(el.querySelector('title'))
    const linkEl = el.querySelector('link[href]') || el.querySelector('link')
    const link = attr(linkEl, 'href') || text(linkEl) || ''
    const snippet = text(el.querySelector('summary')) || text(el.querySelector('content'))
    const date = text(el.querySelector('updated')) || text(el.querySelector('published')) || new Date().toISOString()
    if (!title) return
    const id = stableId(sourceId, link || null, title, date)
    items.push({ id, sourceId, title, snippet: snippet || undefined, date, link: link || undefined })
  })

  return items
}
