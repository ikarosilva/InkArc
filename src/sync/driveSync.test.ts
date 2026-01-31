import { describe, it, expect, beforeEach, vi } from 'vitest'

const storage: Record<string, string> = {}
const localStorageMock = {
  getItem: (key: string) => storage[key] ?? null,
  setItem: (key: string, value: string) => { storage[key] = value },
  removeItem: (key: string) => { delete storage[key] },
  clear: () => { for (const k of Object.keys(storage)) delete storage[k] },
  get length() { return Object.keys(storage).length },
  key: () => null,
}
vi.stubGlobal('localStorage', localStorageMock)

import {
  getSyncStatus,
  setLastSyncFailure,
  getLastSyncedAt,
} from './driveSync'

const SYNC_STATUS_KEY = 'inkarc-sync-status'
const LAST_SYNC_KEY = 'inkarc-last-synced'

describe('Drive sync status', () => {
  beforeEach(() => {
    localStorage.removeItem(SYNC_STATUS_KEY)
    localStorage.removeItem(LAST_SYNC_KEY)
  })

  it('getSyncStatus returns empty when nothing stored', () => {
    const status = getSyncStatus()
    expect(status.lastSuccessAt).toBeNull()
    expect(status.lastFailureAt).toBeNull()
    expect(status.lastFailureMessage).toBeNull()
  })

  it('getLastSyncedAt returns null when nothing stored', () => {
    expect(getLastSyncedAt()).toBeNull()
  })

  it('setLastSyncFailure persists failure time and message', () => {
    setLastSyncFailure('Network error')
    const status = getSyncStatus()
    expect(status.lastFailureAt).toBeDefined()
    expect(status.lastFailureMessage).toBe('Network error')
    expect(status.lastSuccessAt).toBeNull()
  })

  it('getLastSyncedAt returns lastSuccessAt from sync status when set', () => {
    const at = new Date().toISOString()
    localStorage.setItem(
      SYNC_STATUS_KEY,
      JSON.stringify({ lastSuccessAt: at, lastFailureAt: null, lastFailureMessage: null })
    )
    expect(getLastSyncedAt()).toBe(at)
  })

  it('getLastSyncedAt falls back to inkarc-last-synced when status has no lastSuccessAt', () => {
    const at = '2025-01-01T12:00:00.000Z'
    localStorage.setItem(LAST_SYNC_KEY, at)
    expect(getLastSyncedAt()).toBe(at)
  })

  it('getSyncStatus tolerates invalid JSON and returns empty', () => {
    localStorage.setItem(SYNC_STATUS_KEY, 'not json')
    const status = getSyncStatus()
    expect(status.lastSuccessAt).toBeNull()
    expect(status.lastFailureAt).toBeNull()
    expect(status.lastFailureMessage).toBeNull()
  })
})
