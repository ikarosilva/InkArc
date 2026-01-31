/**
 * Tries to fetch a URL as a PDF. Returns the blob if successful (response ok and PDF content),
 * otherwise null (CORS, not PDF, network error, etc.).
 */
export async function tryFetchPdfAsBlob(url: string): Promise<Blob | null> {
  try {
    const res = await fetch(url, { method: 'GET', mode: 'cors' })
    if (!res.ok) return null
    const contentType = res.headers.get('content-type') ?? ''
    const blob = await res.blob()
    if (blob.type === 'application/pdf' || contentType.includes('application/pdf')) return blob
    return null
  } catch {
    return null
  }
}
