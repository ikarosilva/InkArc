import { useState } from 'react'
import InkArcMark from './components/InkArcMark'
import Feeds from './sections/Feeds'
import Library from './sections/Library'
import Reader from './sections/Reader'
import Notes from './sections/Notes'
import SourcesTopics from './sections/SourcesTopics'
import Settings from './sections/Settings'
import SystemLogs from './sections/SystemLogs'

const SECTIONS = [
  'New',
  'Reader',
  'Library',
  'Notes',
  'Channels',
  'Settings',
  'System Logs',
] as const

type SectionId = (typeof SECTIONS)[number]

const SIDEBAR_LABELS: Record<SectionId, string> = {
  'New': 'New',
  'Reader': 'Reader',
  'Library': 'Library',
  'Notes': 'Notes',
  'Channels': 'Channels',
  'Settings': 'Settings',
  'System Logs': 'Logs',
}

export default function App() {
  const [active, setActive] = useState<SectionId>('New')
  const [readerArticleId, setReaderArticleId] = useState<string | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const openReader = (articleId: string) => {
    setReaderArticleId(articleId)
    setActive('Reader')
  }

  const closeReader = () => {
    setReaderArticleId(null)
  }

  const sidebarWidth = sidebarCollapsed ? 52 : 220

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside
        style={{
          width: sidebarWidth,
          minWidth: sidebarWidth,
          borderRight: '1px solid var(--inkarc-border)',
          background: 'var(--inkarc-sidebar)',
          padding: '1rem 0',
          position: 'relative',
        }}
      >
        <div
          style={{
            padding: sidebarCollapsed ? '0.5rem' : '0 1rem 1rem',
            borderBottom: '1px solid var(--inkarc-border)',
            marginBottom: '0.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
            gap: '0.5rem',
          }}
        >
          <span style={{ color: 'var(--inkarc-accent)', display: 'inline-flex', flexShrink: 0 }}>
            <InkArcMark size={sidebarCollapsed ? 20 : 22} />
          </span>
          {!sidebarCollapsed && (
            <strong style={{ color: 'var(--inkarc-accent)' }}>InkArc</strong>
          )}
        </div>
        <nav>
          {SECTIONS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              title={id}
              style={{
                display: 'block',
                width: '100%',
                padding: sidebarCollapsed ? '0.5rem' : '0.5rem 1rem',
                border: 'none',
                background: active === id ? 'var(--inkarc-border)' : 'transparent',
                color: 'var(--inkarc-text)',
                textAlign: sidebarCollapsed ? 'center' : 'left',
                cursor: 'pointer',
                fontSize: sidebarCollapsed ? '0.8rem' : '0.9rem',
              }}
            >
              {sidebarCollapsed ? SIDEBAR_LABELS[id].slice(0, 1) : SIDEBAR_LABELS[id]}
            </button>
          ))}
        </nav>
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            position: 'absolute',
            top: '50%',
            right: -12,
            transform: 'translateY(-50%)',
            width: 12,
            height: 48,
            padding: 0,
            border: '1px solid var(--inkarc-border)',
            borderLeft: 'none',
            borderRadius: '0 4px 4px 0',
            background: 'var(--inkarc-sidebar)',
            color: 'var(--inkarc-muted)',
            cursor: 'pointer',
            fontSize: '0.7rem',
            zIndex: 1,
          }}
        >
          {sidebarCollapsed ? '›' : '‹'}
        </button>
      </aside>
      <main style={{ flex: 1, padding: '1.5rem', overflow: 'auto', minWidth: 0 }}>
        <header style={{ marginBottom: '1.5rem', color: 'var(--inkarc-muted)', fontSize: '0.85rem' }}>
          {active}
        </header>
        <SectionContent
          section={active}
          readerArticleId={readerArticleId}
          onOpenReader={openReader}
          onCloseReader={closeReader}
        />
      </main>
    </div>
  )
}

function SectionContent({
  section,
  readerArticleId,
  onOpenReader,
  onCloseReader,
}: {
  section: SectionId
  readerArticleId: string | null
  onOpenReader: (articleId: string) => void
  onCloseReader: () => void
}) {
  switch (section) {
    case 'New':
      return <Feeds />
    case 'Reader':
      return (
        <Reader
          articleId={readerArticleId}
          onClose={onCloseReader}
          onSelectArticle={onOpenReader}
        />
      )
    case 'Library':
      return <Library onOpenReader={onOpenReader} />
    case 'Notes':
      return <Notes onOpenReader={onOpenReader} />
    case 'Channels':
      return <SourcesTopics />
    case 'Settings':
      return <Settings />
    case 'System Logs':
      return <SystemLogs />
    default:
      return null
  }
}
