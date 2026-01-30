import { useState } from 'react'
import { factoryResetLocalStorage } from '../store'
import { deletePdfDatabase } from '../pdfStore'

export default function Settings() {
  const [resetting, setResetting] = useState(false)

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <button
        type="button"
        className="inkarc-btn inkarc-btn-danger"
        onClick={handleFactoryReset}
        disabled={resetting}
      >
        {resetting ? 'Resetting…' : 'Factory reset'}
      </button>
      <p style={{ color: 'var(--inkarc-muted)', fontSize: '0.9rem', maxWidth: 400 }}>
        Deletes all user app data: library, shelves, channels, feed items, notes, and stored PDFs. The app will reload with empty state.
      </p>
    </div>
  )
}
