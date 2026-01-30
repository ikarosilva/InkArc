import { getArticleIdsWithNotes, getArticle } from '../store'

export default function Notes({
  onOpenReader,
}: {
  onOpenReader: (articleId: string) => void
}) {
  const idsWithNotes = getArticleIdsWithNotes()
  const items = idsWithNotes
    .map((id) => {
      const a = getArticle(id)
      return a ? { id, title: a.title } : null
    })
    .filter(Boolean) as { id: string; title: string }[]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <p style={{ color: 'var(--inkarc-muted)', maxWidth: 560 }}>
        Notes are stored per paper and edited in the Reader (Notes panel). Papers with saved notes are listed below; open one in the Reader to view or edit.
      </p>
      {items.length === 0 ? (
        <p style={{ color: 'var(--inkarc-muted)' }}>
          No notes yet. Open a paper in the Reader and use the Notes panel to add annotations.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {items.map(({ id, title }) => (
            <li
              key={id}
              style={{
                padding: '0.75rem',
                border: '1px solid var(--inkarc-border)',
                borderRadius: 8,
                marginBottom: '0.5rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 500 }}>{title}</span>
              <button
                type="button"
                className="inkarc-btn inkarc-btn-primary inkarc-btn-sm"
                onClick={() => onOpenReader(id)}
              >
                Open in Reader
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
