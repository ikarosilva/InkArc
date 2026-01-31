import { useState } from 'react'
import { factoryResetLocalStorage } from '../store'
import { deletePdfDatabase } from '../pdfStore'
import { getAccessToken } from '../sync/googleAuth'
import {
  uploadToDrive,
  downloadFromDrive,
  getSyncStatus,
  setLastSyncFailure,
} from '../sync/driveSync'
import type { SyncStatus } from '../sync/driveSync'

export default function Settings() {
  const [resetting, setResetting] = useState(false)
  const [syncing, setSyncing] = useState<'upload' | 'download' | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => getSyncStatus())

  const handleFactoryReset = () => {
    if (!window.confirm('Factory reset will delete all library papers, shelves, channels, feed items, notes, and stored PDFs. This cannot be undone. Continue?')) {
      return
    }
    setResetting(true)
    factoryResetLocalStorage()
    deletePdfDatabase()
      .then(() => {
        window.location.reload()
      })
      .catch(() => {
        window.location.reload()
      })
  }

  const handleUpload = async () => {
    setSyncError(null)
    setSyncing('upload')
    try {
      const token = await getAccessToken()
      await uploadToDrive(token)
      setLastSynced(getLastSyncedAt())
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setSyncing(null)
    }
  }

  const handleDownload = async () => {
    setSyncError(null)
    setSyncing('download')
    try {
      const token = await getAccessToken()
      await downloadFromDrive(token)
      window.location.reload()
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Download failed')
      setSyncing(null)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <section>
        <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--inkarc-muted)' }}>
          Google Drive sync
        </h3>
        <p style={{ color: 'var(--inkarc-muted)', fontSize: '0.9rem', maxWidth: 400, marginBottom: '0.75rem' }}>
          Sign in with Google to upload or download your library, channels, feed items, notes, and PDFs. Data is stored in your Drive App Data (hidden from your Drive file list). Configure <code style={{ fontSize: '0.85em' }}>VITE_GOOGLE_CLIENT_ID</code> to enable (see README).
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <button
            type="button"
            className="inkarc-btn inkarc-btn-primary"
            onClick={handleUpload}
            disabled={syncing !== null}
          >
            {syncing === 'upload' ? 'Uploading…' : 'Upload to Drive'}
          </button>
          <button
            type="button"
            className="inkarc-btn"
            onClick={handleDownload}
            disabled={syncing !== null}
          >
            {syncing === 'download' ? 'Downloading…' : 'Download from Drive'}
          </button>
        </div>
        {(syncStatus.lastSuccessAt || syncStatus.lastFailureAt) && (
          <div style={{ fontSize: '0.85rem', color: 'var(--inkarc-muted)', marginTop: '0.5rem' }}>
            {syncStatus.lastSuccessAt && (
              <p style={{ marginBottom: '0.25rem', marginTop: 0 }}>
                Last success: {new Date(syncStatus.lastSuccessAt).toLocaleString()}
              </p>
            )}
            {syncStatus.lastFailureAt && (
              <p style={{ marginBottom: 0, marginTop: 0, color: 'var(--inkarc-error, #c53030)' }}>
                Last failure: {syncStatus.lastFailureMessage ?? 'Unknown'} ({new Date(syncStatus.lastFailureAt).toLocaleString()})
              </p>
            )}
          </div>
        )}
        {syncError && (
          <p style={{ color: 'var(--inkarc-error, #c53030)', fontSize: '0.9rem', marginTop: '0.5rem', marginBottom: 0 }}>
            {syncError}
          </p>
        )}
      </section>

      <section>
        <h3 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--inkarc-muted)' }}>
          Factory reset
        </h3>
        <button
          type="button"
          className="inkarc-btn inkarc-btn-danger"
          onClick={handleFactoryReset}
          disabled={resetting}
        >
          {resetting ? 'Resetting…' : 'Factory reset'}
        </button>
        <p style={{ color: 'var(--inkarc-muted)', fontSize: '0.9rem', maxWidth: 400, marginTop: '0.5rem' }}>
          Deletes all user app data: library, shelves, channels, feed items, notes, and stored PDFs. The app will reload with empty state.
        </p>
      </section>
    </div>
  )
}
