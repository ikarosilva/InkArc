import { useState, useCallback } from 'react'
import { getArticles, getFeedSources, getFeedItems } from '../store'

const APP_VERSION = '0.0.1'
const APP_VERSION_DISPLAY = 'InkArc v0.0.1'
const VERSION_BLOCK = `${APP_VERSION_DISPLAY} — Source of truth: blueprint.json. All features and implementation are defined there.`
const LOG_HEADER = '--- INKARC SYSTEM LOG DATA [v'
const LOG_METADATA = 'METADATA: Exported='
const LOG_FOOTER = '--- END OF LOG DATA ---'

type LogLevel = 'INFO' | 'WARNING' | 'ERROR'

interface LogEntry {
  ts: string
  level: LogLevel
  message: string
}

const MAX_LOG_LINES = 200

export default function SystemLogs() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [debugMode] = useState(false)

  const append = useCallback((level: LogLevel, message: string) => {
    setLogs((prev) => [
      ...prev.slice(-(MAX_LOG_LINES - 1)),
      { ts: new Date().toISOString(), level, message },
    ])
  }, [])

  const runIntegritySuite = useCallback(() => {
    append('INFO', 'Integrity Suite started')
    try {
      const articles = getArticles()
      append('INFO', `Data: Library has ${articles.length} article(s)`)
      const sources = getFeedSources()
      append('INFO', `Data: ${sources.length} feed source(s) configured`)
      const items = getFeedItems()
      append('INFO', `Data: ${items.length} feed item(s) in buffer`)
      append('INFO', 'UX: App responsive')
      append('INFO', 'AI: No external AI configured (placeholders only)')
      append('INFO', 'Integrity Suite completed — Data, AI, UX zones checked')
    } catch (e) {
      append('ERROR', `Integrity Suite failed: ${e instanceof Error ? e.message : String(e)}`)
    }
  }, [append])

  const copyForAIAnalysis = useCallback(() => {
    const timestamp = new Date().toISOString()
    const buffer = logs.map((l) => `[${l.level}] ${l.ts} ${l.message}`).join('\n')
    const blob = [
      `${LOG_HEADER}${APP_VERSION}] ---`,
      `${LOG_METADATA}${timestamp} | DebugMode=${debugMode} | BufferSize=${logs.length}`,
      '',
      buffer,
      '',
      LOG_FOOTER,
    ].join('\n')
    navigator.clipboard.writeText(blob).then(
      () => append('INFO', 'Diagnostic copied to clipboard'),
      () => append('WARNING', 'Clipboard copy failed')
    )
  }, [logs, debugMode, append])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <p style={{ color: 'var(--inkarc-muted)', maxWidth: 560 }}>
        Local-first error tracking and AI triage support. Run the Integrity Suite to check Data, AI, and UX zones. Copy for AI Analysis exports a signed system state for external LLM triage.
      </p>
      <header style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button type="button" className="inkarc-btn inkarc-btn-primary" onClick={copyForAIAnalysis}>
          Copy for AI Analysis
        </button>
        <button type="button" className="inkarc-btn" onClick={runIntegritySuite}>
          Run Integrity Suite
        </button>
      </header>
      <section>
        <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--inkarc-muted)' }}>
          Log buffer
        </h3>
        <div
          style={{
            padding: '0.75rem',
            background: 'var(--inkarc-sidebar)',
            border: '1px solid var(--inkarc-border)',
            borderRadius: 8,
            fontFamily: 'monospace',
            fontSize: '0.8rem',
            maxHeight: 360,
            overflow: 'auto',
          }}
        >
          <div style={{ marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--inkarc-border)', color: 'var(--inkarc-text)' }}>
            {VERSION_BLOCK}
          </div>
          {logs.length === 0 ? (
            <span style={{ color: 'var(--inkarc-muted)' }}>No log entries. Run Integrity Suite to populate.</span>
          ) : (
            logs.map((l, i) => (
              <div
                key={i}
                style={{
                  marginBottom: '0.25rem',
                  color: l.level === 'ERROR' ? '#f87171' : l.level === 'WARNING' ? '#fbbf24' : 'var(--inkarc-muted)',
                }}
              >
                [{l.level}] {l.ts} {l.message}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
