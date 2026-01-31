import { useRef, useState, useMemo } from 'react'
import {
  getArticles,
  deleteArticle,
  sortArticles,
  addArticle,
  updateArticle,
  getShelves,
  addShelf,
  getArticleNotes,
} from '../store'
import { savePdf, deletePdf } from '../pdfStore'
import type { Article, LibrarySortField, Shelf } from '../types'

const SORT_OPTIONS: { value: LibrarySortField; label: string }[] = [
  { value: 'dateAdded', label: 'Date Added' },
  { value: 'rating', label: 'Rating' },
  { value: 'topic', label: 'Topic' },
  { value: 'queue', label: 'Queue' },
  { value: 'shelf', label: 'Shelf' },
  { value: 'authors', label: 'Author' },
  { value: 'publicationDate', label: 'Publication Date' },
]

const QUEUE_ID = 'queue'

function notesPreview(notes: string, maxLen = 80): string {
  const t = notes.trim()
  if (!t) return '—'
  return t.length <= maxLen ? t : t.slice(0, maxLen) + '…'
}

export default function Library({
  onOpenReader,
}: {
  onOpenReader: (articleId: string) => void
}) {
  const [view, setView] = useState<'cards' | 'list'>('cards')
  const [sortBy, setSortBy] = useState<LibrarySortField>('dateAdded')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [adding, setAdding] = useState(false)
  const [filterShelfId, setFilterShelfId] = useState<string | null>(null)
  const [shelvesOpen, setShelvesOpen] = useState(false)
  const [newShelfName, setNewShelfName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const shelves = useMemo(() => getShelves(), [refresh])
  const allArticles = useMemo(() => getArticles(), [refresh])
  const filteredArticles = useMemo(
    () =>
      filterShelfId == null
        ? allArticles
        : allArticles.filter((a) => (a.shelfId ?? QUEUE_ID) === filterShelfId),
    [allArticles, filterShelfId]
  )
  const articles = useMemo(
    () => sortArticles(filteredArticles, sortBy, shelves),
    [filteredArticles, sortBy, shelves]
  )

  const handleDelete = async (id: string) => {
    if (deleteConfirm === id) {
      const article = getArticles().find((a) => a.id === id)
      if (article?.pdfStorageId) await deletePdf(article.pdfStorageId)
      deleteArticle(id)
      setDeleteConfirm(null)
      setRefresh((r) => r + 1)
    } else {
      setDeleteConfirm(id)
    }
  }

  const handleAddPaper = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file?.type.includes('pdf')) return
    setAdding(true)
    try {
      const pdfStorageId = crypto.randomUUID()
      await savePdf(pdfStorageId, file)
      const title = file.name.replace(/\.pdf$/i, '') || 'Untitled'
      addArticle({
        title,
        authors: '',
        inQueue: false,
        shelfId: QUEUE_ID,
        pdfStorageId,
      })
      setRefresh((r) => r + 1)
    } finally {
      setAdding(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          style={{ display: 'none' }}
          aria-hidden
        />
        <button
          type="button"
          className="inkarc-btn"
          onClick={handleAddPaper}
          disabled={adding}
        >
          {adding ? 'Adding…' : 'Add Paper'}
        </button>
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            className={`inkarc-btn ${shelvesOpen ? 'inkarc-btn-active' : ''}`}
            onClick={() => setShelvesOpen((o) => !o)}
          >
            Shelves
          </button>
          {shelvesOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                marginTop: 4,
                padding: '0.75rem',
                background: 'var(--inkarc-sidebar)',
                border: '1px solid var(--inkarc-border)',
                borderRadius: 8,
                minWidth: 200,
                zIndex: 10,
              }}
            >
              <div style={{ fontSize: '0.85rem', color: 'var(--inkarc-muted)', marginBottom: '0.5rem' }}>
                Filter by shelf
              </div>
              <button
                type="button"
                className="inkarc-btn inkarc-btn-sm"
                style={{ display: 'block', width: '100%', marginBottom: '0.5rem' }}
                onClick={() => { setFilterShelfId(null); setShelvesOpen(false) }}
              >
                All
              </button>
              {shelves.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="inkarc-btn inkarc-btn-sm"
                  style={{
                    display: 'block',
                    width: '100%',
                    marginBottom: '0.5rem',
                    background: filterShelfId === s.id ? 'var(--inkarc-border)' : undefined,
                  }}
                  onClick={() => { setFilterShelfId(s.id); setShelvesOpen(false) }}
                >
                  {s.name}
                </button>
              ))}
              <div style={{ marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--inkarc-border)' }}>
                <input
                  type="text"
                  placeholder="New shelf name"
                  value={newShelfName}
                  onChange={(e) => setNewShelfName(e.target.value)}
                  className="inkarc-input"
                  style={{ width: '100%', marginBottom: '0.5rem' }}
                />
                <button
                  type="button"
                  className="inkarc-btn inkarc-btn-sm"
                  onClick={() => {
                    if (newShelfName.trim()) {
                      addShelf(newShelfName.trim())
                      setNewShelfName('')
                      setRefresh((r) => r + 1)
                    }
                  }}
                >
                  Add shelf
                </button>
              </div>
            </div>
          )}
        </div>
        <span style={{ width: '1px', alignSelf: 'stretch', background: 'var(--inkarc-border)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <label htmlFor="sort" style={{ color: 'var(--inkarc-muted)', fontSize: '0.85rem' }}>
            Sort by
          </label>
          <select
            id="sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as LibrarySortField)}
            className="inkarc-select"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          <button
            type="button"
            className={`inkarc-btn ${view === 'cards' ? 'inkarc-btn-active' : ''}`}
            onClick={() => setView('cards')}
          >
            Cards
          </button>
          <button
            type="button"
            className={`inkarc-btn ${view === 'list' ? 'inkarc-btn-active' : ''}`}
            onClick={() => setView('list')}
          >
            List
          </button>
        </div>
      </header>

      {articles.length === 0 ? (
        <p style={{ color: 'var(--inkarc-muted)' }}>
          No papers in the library. Add papers with Add Paper or filter by a different shelf.
        </p>
      ) : view === 'cards' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '1rem',
          }}
        >
          {articles.map((a) => (
            <ArticleCard
              key={a.id}
              article={a}
              shelves={shelves}
              notes={getArticleNotes(a.id)}
              onOpenReader={() => onOpenReader(a.id)}
              onDelete={() => handleDelete(a.id)}
              onCancelDelete={() => setDeleteConfirm(null)}
              onMoveShelf={(shelfId) => {
                updateArticle(a.id, { shelfId })
                setRefresh((r) => r + 1)
              }}
              confirmDelete={deleteConfirm === a.id}
            />
          ))}
        </div>
      ) : (
        <table className="inkarc-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Title</th>
              <th>Author</th>
              <th>Shelf</th>
              <th>Topic</th>
              <th>Rating</th>
              <th>Date</th>
              <th>Notes</th>
              <th style={{ width: 180 }} />
            </tr>
          </thead>
          <tbody>
            {articles.map((a) => (
              <tr key={a.id}>
                <td>{a.title}</td>
                <td style={{ color: 'var(--inkarc-muted)' }}>{a.authors}</td>
                <td>
                  <select
                    className="inkarc-select"
                    value={a.shelfId ?? QUEUE_ID}
                    onChange={(e) => {
                      updateArticle(a.id, { shelfId: e.target.value })
                      setRefresh((r) => r + 1)
                    }}
                    style={{ fontSize: '0.85rem' }}
                  >
                    {shelves.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </td>
                <td>{a.topic ?? '—'}</td>
                <td>{a.rating ?? '—'}</td>
                <td style={{ color: 'var(--inkarc-muted)', fontSize: '0.85rem' }}>
                  {a.publicationDate ? new Date(a.publicationDate).toLocaleDateString() : '—'}
                </td>
                <td style={{ maxWidth: 200, fontSize: '0.85rem', color: 'var(--inkarc-muted)' }}>
                  {notesPreview(getArticleNotes(a.id))}
                </td>
                <td>
                  {a.pdfStorageId && (
                    <button
                      type="button"
                      className="inkarc-btn inkarc-btn-sm"
                      onClick={() => onOpenReader(a.id)}
                    >
                      Open Reader
                    </button>
                  )}
                  {a.sourceUrl && !a.pdfStorageId && (
                    <a
                      href={a.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inkarc-btn inkarc-btn-sm"
                      style={{ textDecoration: 'none', color: 'inherit', marginRight: '0.25rem' }}
                    >
                      Open URL
                    </a>
                  )}
                  <button
                    type="button"
                    className="inkarc-btn inkarc-btn-sm inkarc-btn-danger"
                    onClick={() => handleDelete(a.id)}
                  >
                    {deleteConfirm === a.id ? 'Confirm?' : 'Delete'}
                  </button>
                  {deleteConfirm === a.id && (
                    <button
                      type="button"
                      className="inkarc-btn inkarc-btn-sm"
                      onClick={() => setDeleteConfirm(null)}
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function ArticleCard({
  article,
  shelves,
  notes,
  onOpenReader,
  onDelete,
  onCancelDelete,
  onMoveShelf,
  confirmDelete,
}: {
  article: Article
  shelves: Shelf[]
  notes: string
  onOpenReader: () => void
  onDelete: () => void
  onCancelDelete: () => void
  onMoveShelf: (shelfId: string) => void
  confirmDelete: boolean
}) {
  const shelfName = shelves.find((s) => s.id === (article.shelfId ?? QUEUE_ID))?.name ?? 'Queue'
  const notesTrimmed = notes.trim()
  return (
    <div
      className="inkarc-card"
      style={{
        padding: '1rem',
        border: '1px solid var(--inkarc-border)',
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem',
      }}
    >
      <h3 style={{ fontSize: '1rem', margin: 0, fontWeight: 600 }}>
        {article.title}
      </h3>
      <p style={{ color: 'var(--inkarc-muted)', fontSize: '0.85rem', margin: 0 }}>
        {article.authors}
      </p>
      {notesTrimmed ? (
        <div style={{ fontSize: '0.85rem', color: 'var(--inkarc-muted)', marginTop: '0.25rem' }}>
          <strong style={{ color: 'var(--inkarc-text)', fontSize: '0.8rem' }}>Notes</strong>
          <p style={{ margin: '0.25rem 0 0', whiteSpace: 'pre-wrap', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' } as React.CSSProperties}>
            {notesTrimmed}
          </p>
        </div>
      ) : null}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: 'auto' }}>
        <span className="inkarc-tag">{shelfName}</span>
        {article.topic && (
          <span className="inkarc-tag">{article.topic}</span>
        )}
        {article.rating != null && (
          <span className="inkarc-tag">★ {article.rating}</span>
        )}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <select
          className="inkarc-select inkarc-btn-sm"
          value={article.shelfId ?? QUEUE_ID}
          onChange={(e) => onMoveShelf(e.target.value)}
          style={{ fontSize: '0.8rem' }}
        >
          {shelves.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
        {article.pdfStorageId && (
          <button
            type="button"
            className="inkarc-btn inkarc-btn-primary inkarc-btn-sm"
            onClick={onOpenReader}
          >
            Open Reader
          </button>
        )}
        {article.sourceUrl && !article.pdfStorageId && (
          <a
            href={article.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inkarc-btn inkarc-btn-primary inkarc-btn-sm"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            Open URL / Get PDF
          </a>
        )}
        <button
          type="button"
          className="inkarc-btn inkarc-btn-sm inkarc-btn-danger"
          onClick={onDelete}
        >
          {confirmDelete ? 'Confirm delete?' : 'Delete'}
        </button>
        {confirmDelete && (
          <button
            type="button"
            className="inkarc-btn inkarc-btn-sm"
            onClick={onCancelDelete}
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}
