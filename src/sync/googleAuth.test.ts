import { describe, it, expect } from 'vitest'
import { getAccessToken } from './googleAuth'

describe('Google auth', () => {
  it('getAccessToken rejects when VITE_GOOGLE_CLIENT_ID is missing', async () => {
    await expect(getAccessToken({})).rejects.toThrow(/VITE_GOOGLE_CLIENT_ID|not configured/)
  })

  it('getAccessToken rejects when VITE_GOOGLE_CLIENT_ID is undefined', async () => {
    await expect(getAccessToken({ VITE_GOOGLE_CLIENT_ID: undefined })).rejects.toThrow(
      /VITE_GOOGLE_CLIENT_ID|not configured/
    )
  })
})
