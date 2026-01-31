/**
 * Google Sign-In for Drive API (token client, app data scope).
 * Requires VITE_GOOGLE_CLIENT_ID from a Google Cloud OAuth 2.0 client (Web application).
 */

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (response: { access_token?: string; error?: string }) => void
          }) => { requestAccessToken: () => void }
        }
      }
    }
  }
}

const GSI_SCRIPT = 'https://accounts.google.com/gsi/client'

function loadScript(): Promise<void> {
  if (document.querySelector(`script[src="${GSI_SCRIPT}"]`)) {
    return Promise.resolve()
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GSI_SCRIPT
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google Sign-In'))
    document.head.appendChild(script)
  })
}

/** Optional env override for tests (clientId empty = not configured). */
export type AuthEnv = { VITE_GOOGLE_CLIENT_ID?: string }

/** Get an access token for Drive App Data (opens Google sign-in if needed). */
export function getAccessToken(envOverride?: AuthEnv): Promise<string> {
  const clientId = (envOverride ?? (import.meta.env as AuthEnv)).VITE_GOOGLE_CLIENT_ID
  if (!clientId) {
    return Promise.reject(
      new Error('Google Drive sync is not configured. Set VITE_GOOGLE_CLIENT_ID (see README).')
    )
  }
  return loadScript().then(
    () =>
      new Promise<string>((resolve, reject) => {
        const client = window.google!.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'https://www.googleapis.com/auth/drive.appdata',
          callback: (res) => {
            if (res.error) reject(new Error(res.error ?? 'Sign-in failed'))
            else if (res.access_token) resolve(res.access_token)
            else reject(new Error('No access token'))
          },
        })
        client.requestAccessToken()
      })
  )
}
