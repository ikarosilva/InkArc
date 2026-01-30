import { useState, useMemo, useCallback } from 'react'
import {
  getFeedSources,
  getFeedItems,
  addFeedItems,
  getFeedReadIds,
  markFeedItemRead,
  markAllFeedItemsRead,
} from '../store'
import type { FeedItem } from '../types'

const MOCK_PLACEHOLDER_ID = 'mock-placeholder'

export default function Feeds() {
  const [refreshing, setRefreshing] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [items, setItems] = useState<FeedItem[]>(() => getFeedItems())
  const [showRead, setShowRead] = useState(false)
  const sources = useMemo(() => getFeedSources(), [refresh])
  const readIds = useMemo(() => new Set(getFeedReadIds()), [refresh])
  const unreadItems = useMemo(() => items.filter((i) => !readIds.has(i.id)), [items, readIds])
  const visibleItems = showRead ? items : unreadItems

  const handleRefresh = useCallback(() => {
    setError(null)
    setRefreshing(true)
    setTimeout(() => {
      try {
        const mockItems: FeedItem[] = [
          {
            id: MOCK_PLACEHOLDER_ID,
            sourceId: 'mock',
            title: 'Sample feed item (Refresh not connected)',
            snippet: 'Configure Channels to add RSS feeds, authors, and citation tracking.',
            date: new Date().toISOString(),
          },
        ]
        addFeedItems(mockItems)
        setItems(getFeedItems())
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Refresh failed')
      } finally {
        setRefreshing(false)
      }
    }, 800)
  }, [])

  const handleMarkRead = useCallback((id: string) => {
    markFeedItemRead(id)
    setRefresh((r) => r + 1)
  }, [])

  const handleMarkAllRead = useCallback(() => {
    markAllFeedItemsRead()
    setRefresh((r) => r + 1)
  }, [])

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

      {sources.length > 0 && (
        <section>
          <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--inkarc-muted)' }}>
            Monitoring
          </h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {sources.map((s) => (
              <li
                key={s.id}
                style={{
                  padding: '0.5rem 0',
                  borderBottom: '1px solid var(--inkarc-border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>{s.name}</span>
                <span className="inkarc-tag">{s.type}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sources.length === 0 && (
        <p style={{ color: 'var(--inkarc-muted)' }}>
          No feeds configured. Add RSS feeds, authors, and citation targets in Channels.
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
                  }}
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
                    <button
                      type="button"
                      className="inkarc-btn"
                      style={{ alignSelf: 'flex-start', fontSize: '0.85rem' }}
                      onClick={() => handleMarkRead(i.id)}
                    >
                      Mark as read
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
