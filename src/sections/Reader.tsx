import { useRef, useState, useEffect } from 'react'
import { getArticle, getArticles, getArticleNotes, setArticleNotes } from '../store'
import { getPdf } from '../pdfStore'

const INSIGHT_TABS = [
  { id: 'reviewer_2', name: 'Reviewer 2 Protocol' },
  { id: 'what_if', name: 'What If Assistant' },
  { id: 'rabbit_hole', name: 'Rabbit Hole Explorer' },
] as const

export default function Reader({
  articleId,
  onClose,
  onSelectArticle,
}: {
  articleId: string | null
  onClose?: () => void
  onSelectArticle?: (articleId: string) => void
}) {
  const [insightsOpen, setInsightsOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [timerVisible, setTimerVisible] = useState(false)
  const [maximized, setMaximized] = useState(false)
  const [activeInsight, setActiveInsight] = useState<(typeof INSIGHT_TABS)[number]['id']>('reviewer_2')
  const [notes, setNotes] = useState('')
  const [sessionStart] = useState(() => Date.now())
  const [showLibraryPicker, setShowLibraryPicker] = useState(false)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const pdfUrlRef = useRef<string | null>(null)

  const article = articleId ? getArticle(articleId) : null
  const libraryArticles = getArticles()

  useEffect(() => {
    if (articleId) setNotes(getArticleNotes(articleId))
    else setNotes('')
  }, [articleId])

  useEffect(() => {
    if (!article?.pdfStorageId) {
      setPdfUrl(null)
      return
    }
    let cancelled = false
    getPdf(article.pdfStorageId).then((blob) => {
      if (cancelled || !blob) {
        setPdfUrl(null)
        return
      }
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
      const url = URL.createObjectURL(blob)
      pdfUrlRef.current = url
      setPdfUrl(url)
    })
    return () => {
      cancelled = true
      if (pdfUrlRef.current) {
        URL.revokeObjectURL(pdfUrlRef.current)
        pdfUrlRef.current = null
      }
      setPdfUrl(null)
    }
  }, [article?.pdfStorageId])

  const saveNotes = (value: string) => {
    if (articleId) setArticleNotes(articleId, value)
  }

  const layout = (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 400,
      }}
    >
      {/* Top bar: title, toggles, maximize */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.5rem 0.75rem',
          borderBottom: '1px solid var(--inkarc-border)',
          flexWrap: 'wrap',
        }}
      >
        {article && (
          <span style={{ fontWeight: 600, flex: 1, minWidth: 0 }}>{article.title}</span>
        )}
        {!article && (
          <span style={{ color: 'var(--inkarc-muted)', flex: 1 }}>No paper selected</span>
        )}
        <button
          type="button"
          className="inkarc-btn inkarc-btn-sm"
          onClick={() => setInsightsOpen((o) => !o)}
          title="Toggle Reader Insights Panel"
        >
          {insightsOpen ? 'Hide Insights' : 'Insights'}
        </button>
        <button
          type="button"
          className="inkarc-btn inkarc-btn-sm"
          onClick={() => setNotesOpen((o) => !o)}
          title="Toggle Reader Notes Panel"
        >
          {notesOpen ? 'Hide Notes' : 'Notes'}
        </button>
        <button
          type="button"
          className="inkarc-btn inkarc-btn-sm"
          onClick={() => setTimerVisible((v) => !v)}
          title="Toggle Session Timer"
        >
          Timer {timerVisible ? 'On' : 'Off'}
        </button>
        <button
          type="button"
          className="inkarc-btn inkarc-btn-sm"
          onClick={() => setMaximized((m) => !m)}
          title="Maximize / Restore PDF Viewer"
        >
          {maximized ? 'Restore' : 'Maximize'}
        </button>
        {onClose && (
          <button type="button" className="inkarc-btn inkarc-btn-sm" onClick={onClose}>
            Close
          </button>
        )}
        {timerVisible && (
          <span style={{ fontSize: '0.85rem', color: 'var(--inkarc-muted)' }}>
            {formatDuration(Date.now() - sessionStart)}
          </span>
        )}
      </header>

      {/* Insights panel (top, collapsible) */}
      {insightsOpen && (
        <div
          style={{
            borderBottom: '1px solid var(--inkarc-border)',
            padding: '0.5rem 0.75rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '0.5rem' }}>
            {INSIGHT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`inkarc-btn inkarc-btn-sm ${activeInsight === tab.id ? 'inkarc-btn-active' : ''}`}
                onClick={() => setActiveInsight(tab.id)}
              >
                {tab.name}
              </button>
            ))}
          </div>
          <div style={{ fontSize: '0.9rem', color: 'var(--inkarc-muted)' }}>
            {activeInsight === 'reviewer_2' && (
              <>
                <p style={{ margin: 0 }}>Adversarial methodology audit.</p>
                <button type="button" className="inkarc-btn inkarc-btn-sm" style={{ marginTop: '0.5rem' }}>
                  Trigger Adversarial Audit
                </button>
              </>
            )}
            {activeInsight === 'what_if' && (
              <>
                <p style={{ margin: 0 }}>Scenario exploration.</p>
                <button type="button" className="inkarc-btn inkarc-btn-sm" style={{ marginTop: '0.5rem' }}>
                  Analyze Scenario
                </button>
              </>
            )}
            {activeInsight === 'rabbit_hole' && (
              <>
                <p style={{ margin: 0 }}>Citation mining & lineage discovery.</p>
                <button type="button" className="inkarc-btn inkarc-btn-sm" style={{ marginTop: '0.5rem' }}>
                  Discover Forward Citations
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main area: PDF viewport + optional notes panel */}
      <div
        style={{
          display: 'flex',
          flex: 1,
          minHeight: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--inkarc-sidebar)',
            padding: '1rem',
            overflow: 'auto',
          }}
        >
          {article ? (
            pdfUrl ? (
              <iframe
                title={article.title}
                src={pdfUrl}
                style={{ width: '100%', height: '100%', minHeight: 360, border: 'none' }}
              />
            ) : article.pdfStorageId ? (
              <div style={{ textAlign: 'center', color: 'var(--inkarc-muted)' }}>
                <p style={{ margin: 0 }}>Loading PDF…</p>
              </div>
            ) : (
              <div
                style={{
                  textAlign: 'center',
                  color: 'var(--inkarc-muted)',
                  maxWidth: 360,
                }}
              >
                <p style={{ margin: 0 }}>PDF viewport</p>
                <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem' }}>
                  No PDF stored for this paper. Use PDF ingestion in Library to add a file.
                </p>
              </div>
            )
          ) : showLibraryPicker && onSelectArticle ? (
            <div style={{ width: '100%', maxWidth: 640 }}>
              <p style={{ marginBottom: '0.75rem', color: 'var(--inkarc-muted)' }}>
                Select a paper from the library
              </p>
              {libraryArticles.length === 0 ? (
                <p style={{ color: 'var(--inkarc-muted)' }}>
                  No papers in the library. Add one from the Library section first.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {libraryArticles.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className="inkarc-btn"
                      onClick={() => {
                        onSelectArticle(a.id)
                        setShowLibraryPicker(false)
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '0.75rem 1rem',
                        border: '1px solid var(--inkarc-border)',
                        borderRadius: 8,
                      }}
                    >
                      <strong style={{ display: 'block' }}>{a.title}</strong>
                      <span style={{ fontSize: '0.85rem', color: 'var(--inkarc-muted)' }}>{a.authors}</span>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="inkarc-btn inkarc-btn-sm"
                onClick={() => setShowLibraryPicker(false)}
                style={{ marginTop: '1rem' }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="inkarc-btn"
              onClick={() => onSelectArticle && setShowLibraryPicker(true)}
              style={{
                textAlign: 'center',
                color: 'var(--inkarc-muted)',
                padding: '2rem',
                border: '1px dashed var(--inkarc-border)',
                borderRadius: 8,
                background: 'transparent',
                cursor: onSelectArticle ? 'pointer' : 'default',
              }}
            >
              <p style={{ margin: 0 }}>No paper selected</p>
              <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem' }}>
                {onSelectArticle ? 'Click to select a paper from the library' : 'Open a paper from the Library section.'}
              </p>
            </button>
          )}
        </div>

        {notesOpen && (
          <aside
            style={{
              width: 320,
              borderLeft: '1px solid var(--inkarc-border)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '0.5rem 0.75rem',
                borderBottom: '1px solid var(--inkarc-border)',
                fontWeight: 600,
                fontSize: '0.9rem',
              }}
            >
              Notes
            </div>
            <textarea
              value={notes}
              onChange={(e) => {
                const v = e.target.value
                setNotes(v)
                saveNotes(v)
              }}
              onBlur={(e) => saveNotes(e.target.value)}
              placeholder="Annotations and output from Reviewer 2, What If, etc."
              style={{
                flex: 1,
                minHeight: 200,
                padding: '0.75rem',
                background: 'var(--inkarc-bg)',
                border: 'none',
                color: 'var(--inkarc-text)',
                resize: 'none',
                font: 'inherit',
              }}
            />
          </aside>
        )}
      </div>
    </div>
  )

  if (maximized) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          background: 'var(--inkarc-bg)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {layout}
      </div>
    )
  }

  return layout
}

function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  if (h > 0) return `${h}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  return `${m}:${String(s % 60).padStart(2, '0')}`
}
