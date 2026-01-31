import { useState, useMemo, useCallback } from 'react'
import {
  getFeedSources,
  getFeedItems,
  addFeedItems,
  getFeedReadIds,
  markFeedItemRead,
  markAllFeedItemsRead,
  addArticle,
} from '../store'
import { savePdf } from '../pdfStore'
import { tryFetchPdfAsBlob } from '../utils/fetchPdf'
import { fetchFeedItems } from '../utils/fetchRss'
import type { FeedItem } from '../types'

const DEFAULT_QUEUE_ID = 'queue'

export default function Feeds() {
  const [refreshing, setRefreshing] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [showRead, setShowRead] = useState(false)
  const [selectedItem, setSelectedItem] = useState<FeedItem | null>(null)
  const [addingToLibrary, setAddingToLibrary] = useState(false)
  const items = useMemo(() => getFeedItems(), [refresh])
  const readIds = useMemo(() => new Set(getFeedReadIds()), [refresh])
  const unreadItems = useMemo(() => items.filter((i) => !readIds.has(i.id)), [items, readIds])
  const visibleItems = showRead ? items : unreadItems

  const handleRefresh = useCallback(async () => {
    setError(null)
    setRefreshing(true)
    try {
      const sources = getFeedSources().filter((s) => s.type === 'rss')
      if (sources.length === 0) {
        setError('No RSS feeds configured. Add feeds in Channels, then try Refresh again.')
        return
      }
      const results = await Promise.allSettled(
        sources.map((s) => fetchFeedItems(s.url, s.id))
      )
      const allItems: FeedItem[] = []
      let failed = 0
      results.forEach((r) => {
        if (r.status === 'fulfilled') allItems.push(...r.value)
        else failed++
      })
      if (allItems.length > 0) {
        addFeedItems(allItems)
        setRefresh((r) => r + 1)
      }
      if (failed > 0 && allItems.length === 0) {
        setError('Could not fetch any feeds (CORS or network). Try adding feeds that allow cross-origin requests.')
      } else if (failed > 0) {
        setError(`Fetched ${allItems.length} items; ${failed} feed(s) failed (CORS or network).`)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Refresh failed')
    } finally {
      setRefreshing(false)
    }
  }, [])

  const handleMarkRead = useCallback((id: string) => {
    markFeedItemRead(id)
    setRefresh((r) => r + 1)
  }, [])

  const handleMarkAllRead = useCallback(() => {
    markAllFeedItemsRead()
    setRefresh((r) => r + 1)
  }, [])

  const handleAddToLibrary = useCallback(
    async (item: FeedItem) => {
      const url = item.link?.trim()
      setAddingToLibrary(true)
      setError(null)
      try {
        if (url) {
          const blob = await tryFetchPdfAsBlob(url)
          if (blob) {
            const pdfStorageId = crypto.randomUUID()
            await savePdf(pdfStorageId, blob)
            addArticle({
              title: item.title,
              authors: '',
              inQueue: false,
              shelfId: DEFAULT_QUEUE_ID,
              pdfStorageId,
            })
          } else {
            addArticle({
              title: item.title,
              authors: '',
              inQueue: false,
              shelfId: DEFAULT_QUEUE_ID,
              sourceUrl: url,
            })
          }
        } else {
          addArticle({
            title: item.title,
            authors: '',
            inQueue: false,
            shelfId: DEFAULT_QUEUE_ID,
          })
        }
        setSelectedItem(null)
        markFeedItemRead(item.id)
        setRefresh((r) => r + 1)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Add to library failed')
      } finally {
        setAddingToLibrary(false)
      }
    },
    []
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <button
          type="button"
          className="inkarc-btn inkarc-btn-primary"
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
        <span style={{ color: 'var(--inkarc-muted)', fontSize: '0.85rem' }}>
          Sweeps tracked authors, followed papers, and RSS from Channels.
        </span>
      </header>

      {error && (
        <p style={{ color: 'var(--inkarc-error, #c53030)', fontSize: '0.9rem', margin: 0 }}>
          {error}
        </p>
      )}

      <section>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.5rem',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <h3 style={{ fontSize: '0.95rem', margin: 0, color: 'var(--inkarc-muted)' }}>
            Updates
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.9rem', color: 'var(--inkarc-muted)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showRead}
                onChange={(e) => setShowRead(e.target.checked)}
                style={{ cursor: 'pointer' }}
              />
              Show read
            </label>
            {unreadItems.length > 0 && (
              <button
                type="button"
                className="inkarc-btn"
                onClick={handleMarkAllRead}
                style={{ fontSize: '0.85rem' }}
              >
                Mark all as read
              </button>
            )}
          </div>
        </div>
        {visibleItems.length === 0 ? (
          <p style={{ color: 'var(--inkarc-muted)' }}>
            {items.length === 0
              ? 'Click Refresh to fetch new publications and citations.'
              : showRead
                ? 'No updates yet.'
                : 'No unread updates. Marked items are hidden. Turn on "Show read" to see them.'}
          </p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {visibleItems.map((i) => {
              const isRead = readIds.has(i.id)
              const isSelected = selectedItem?.id === i.id
              return (
                <li
                  key={i.id}
                  className="inkarc-card"
                  style={{
                    padding: '1rem',
                    border: '1px solid var(--inkarc-border)',
                    borderRadius: 8,
                    marginBottom: '0.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    opacity: isRead ? 0.75 : 1,
                    cursor: 'pointer',
                    borderColor: isSelected ? 'var(--inkarc-accent)' : undefined,
                  }}
                  onClick={() => setSelectedItem(isSelected ? null : i)}
                >
                  <div style={{ flex: 1 }}>
                    {isRead && (
                      <span className="inkarc-tag" style={{ fontSize: '0.75rem', marginBottom: '0.25rem', display: 'inline-block' }}>
                        Read
                      </span>
                    )}
                    <strong>{i.title}</strong>
                    {i.snippet && (
                      <p style={{ margin: '0.25rem 0 0', color: 'var(--inkarc-muted)', fontSize: '0.9rem' }}>
                        {i.snippet}
                      </p>
                    )}
                    <span style={{ fontSize: '0.8rem', color: 'var(--inkarc-muted)' }}>
                      {new Date(i.date).toLocaleString()}
                    </span>
                  </div>
                  {!isRead && (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="inkarc-btn inkarc-btn-primary"
                        style={{ fontSize: '0.85rem' }}
                        disabled={addingToLibrary}
                        onClick={() => handleAddToLibrary(i)}
                      >
                        {addingToLibrary && selectedItem?.id === i.id ? 'Adding…' : 'Add to Library'}
                      </button>
                      <button
                        type="button"
                        className="inkarc-btn"
                        style={{ fontSize: '0.85rem' }}
                        onClick={() => handleMarkRead(i.id)}
                      >
                        Mark as read
                      </button>
                      {i.link && (
                        <a
                          href={i.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inkarc-btn"
                          style={{ fontSize: '0.85rem', textDecoration: 'none', color: 'inherit' }}
                        >
                          Open URL
                        </a>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {selectedItem && (
        <section
          className="inkarc-card"
          style={{
            position: 'sticky',
            bottom: 0,
            padding: '1rem',
            border: '1px solid var(--inkarc-border)',
            borderRadius: 8,
            background: 'var(--inkarc-sidebar)',
          }}
        >
          <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.95rem' }}>Preview</h4>
          <strong>{selectedItem.title}</strong>
          {selectedItem.snippet && (
            <p style={{ margin: '0.25rem 0 0.5rem', color: 'var(--inkarc-muted)', fontSize: '0.9rem' }}>
              {selectedItem.snippet}
            </p>
          )}
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--inkarc-muted)' }}>
            {selectedItem.link ? 'Add to Library will try to fetch the PDF; if that fails, a library card with Open URL will be created.' : 'No link — Add to Library creates a card without PDF.'}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="inkarc-btn inkarc-btn-primary"
              disabled={addingToLibrary}
              onClick={() => handleAddToLibrary(selectedItem)}
            >
              {addingToLibrary ? 'Adding…' : 'Add to Library'}
            </button>
            <button type="button" className="inkarc-btn" onClick={() => setSelectedItem(null)}>
              Close
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
