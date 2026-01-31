import { useRef, useState, useMemo } from 'react'
import { getFeedSources, addFeedSource, removeFeedSource } from '../store'
import { parseOpmlXml } from '../utils/parseOpml'

const CATALOG: { category: string; feeds: { name: string; url: string }[] }[] = [
  {
    category: 'Science',
    feeds: [
      { name: 'Nature', url: 'https://www.nature.com/nature.rss' },
      { name: 'Science', url: 'https://www.science.org/action/showFeed?type=etoc&feed=rss&jc=science' },
      { name: 'arXiv cs.AI', url: 'https://rss.arxiv.org/rss/cs.AI' },
    ],
  },
  {
    category: 'Tech',
    feeds: [
      { name: 'Hacker News', url: 'https://hnrss.org/frontpage' },
      { name: 'Lobsters', url: 'https://lobste.rs/rss' },
    ],
  },
  {
    category: 'ML',
    feeds: [
      { name: 'ML Papers (arXiv)', url: 'https://rss.arxiv.org/rss/cs.LG' },
      { name: 'Distill', url: 'https://distill.pub/feed.xml' },
    ],
  },
]

export default function SourcesTopics() {
  const [refresh, setRefresh] = useState(0)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [selectedCatalog, setSelectedCatalog] = useState<Set<string>>(new Set())
  const [customName, setCustomName] = useState('')
  const [customUrl, setCustomUrl] = useState('')
  const [opmlError, setOpmlError] = useState<string | null>(null)
  const opmlInputRef = useRef<HTMLInputElement>(null)

  const sources = useMemo(() => getFeedSources(), [refresh])

  const handleOpmlImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    setOpmlError(null)
    if (!file) return
    try {
      const text = await file.text()
      const feeds = parseOpmlXml(text)
      if (feeds.length === 0) {
        setOpmlError('No feeds found in OPML file.')
        return
      }
      feeds.forEach((f) => addFeedSource({ name: f.name, url: f.url, type: 'rss' }))
      setRefresh((r) => r + 1)
    } catch (err) {
      setOpmlError(err instanceof Error ? err.message : 'Failed to import OPML.')
    }
  }

  const addFromCatalog = () => {
    CATALOG.flatMap((c) => c.feeds).forEach((f) => {
      const key = `${f.name}|${f.url}`
      if (selectedCatalog.has(key)) {
        addFeedSource({ name: f.name, url: f.url, type: 'rss' })
      }
    })
    setSelectedCatalog(new Set())
    setCatalogOpen(false)
    setRefresh((r) => r + 1)
  }

  const addCustom = () => {
    const name = customName.trim()
    const url = customUrl.trim()
    if (name && url) {
      addFeedSource({ name, url, type: 'rss' })
      setCustomName('')
      setCustomUrl('')
      setRefresh((r) => r + 1)
    }
  }

  const toggleCatalogItem = (name: string, url: string) => {
    const key = `${name}|${url}`
    setSelectedCatalog((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <p style={{ color: 'var(--inkarc-muted)', maxWidth: 560 }}>
        Configure which RSS feeds (channels) are monitored for New. Add from the curated catalog or paste any RSS/Atom URL.
      </p>

      <header style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <input
          ref={opmlInputRef}
          type="file"
          accept=".opml,application/xml,text/xml"
          onChange={handleOpmlImport}
          style={{ display: 'none' }}
          aria-hidden
        />
        <button
          type="button"
          className="inkarc-btn inkarc-btn-primary"
          onClick={() => setCatalogOpen(true)}
        >
          Add from catalog
        </button>
        <button
          type="button"
          className="inkarc-btn"
          onClick={() => opmlInputRef.current?.click()}
        >
          Import OPML File
        </button>
      </header>
      {opmlError && (
        <p style={{ color: 'var(--inkarc-error, #c53030)', fontSize: '0.9rem', margin: 0 }}>
          {opmlError}
        </p>
      )}

      {catalogOpen && (
        <div
          className="inkarc-card"
          style={{
            padding: '1rem',
            border: '1px solid var(--inkarc-border)',
            borderRadius: 8,
          }}
        >
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1rem' }}>Monitoring Feeds — Add from catalog</h3>
          <p style={{ color: 'var(--inkarc-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Select feeds to add. For more feeds, see Feedspot or Awesome RSS Feeds; copy the RSS/Atom URL and use Add Custom below.
          </p>
          {CATALOG.map((cat) => (
            <div key={cat.category} style={{ marginBottom: '1rem' }}>
              <strong style={{ fontSize: '0.9rem', color: 'var(--inkarc-muted)' }}>{cat.category}</strong>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0.25rem 0 0' }}>
                {cat.feeds.map((f) => {
                  const key = `${f.name}|${f.url}`
                  return (
                    <li key={key} style={{ marginBottom: '0.25rem' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={selectedCatalog.has(key)}
                          onChange={() => toggleCatalogItem(f.name, f.url)}
                        />
                        <span>{f.name}</span>
                        <span style={{ color: 'var(--inkarc-muted)', fontSize: '0.8rem' }}>{f.url}</span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="inkarc-btn inkarc-btn-primary" onClick={addFromCatalog}>
              Add selected to Monitoring Feeds
            </button>
            <button type="button" className="inkarc-btn" onClick={() => setCatalogOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <section>
        <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--inkarc-muted)' }}>
          Add Custom RSS/JSON Feed
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'flex-end' }}>
          <input
            type="text"
            placeholder="Feed name"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className="inkarc-input"
            style={{ width: 180 }}
          />
          <input
            type="url"
            placeholder="RSS/Atom URL"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            className="inkarc-input"
            style={{ flex: 1, minWidth: 260 }}
          />
          <button type="button" className="inkarc-btn inkarc-btn-primary" onClick={addCustom}>
            Add New Source
          </button>
        </div>
      </section>

      <section>
        <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--inkarc-muted)' }}>
          Active channels (Monitoring Feeds)
        </h3>
        {sources.length === 0 ? (
          <p style={{ color: 'var(--inkarc-muted)' }}>No feeds added yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {sources.map((s) => (
              <li
                key={s.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.5rem 0',
                  borderBottom: '1px solid var(--inkarc-border)',
                }}
              >
                <span>{s.name}</span>
                <span style={{ color: 'var(--inkarc-muted)', fontSize: '0.85rem' }}>{s.url}</span>
                <button
                  type="button"
                  className="inkarc-btn inkarc-btn-sm inkarc-btn-danger"
                  onClick={() => {
                    removeFeedSource(s.id)
                    setRefresh((r) => r + 1)
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
