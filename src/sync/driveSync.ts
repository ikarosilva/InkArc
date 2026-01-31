/**
 * Google Drive App Data sync: upload/download InkArc data and PDFs.
 * Uses Drive API v3 with appDataFolder (hidden per-user app storage).
 */
import type { SyncPayload } from '../store'
import { getSyncPayload, loadSyncPayload } from '../store'
import { getPdf, savePdf, deletePdfDatabase } from '../pdfStore'
import { getArticles } from '../store'

const DATA_FILE_NAME = 'inkarc-data.json'
const PDF_PREFIX = 'pdf-'

async function driveFetch(
  accessToken: string,
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  return fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
  })
}

/** List files in app data folder. */
export async function listAppDataFiles(accessToken: string): Promise<{ id: string; name: string }[]> {
  const q = encodeURIComponent("'appDataFolder' in parents and trashed = false")
  const res = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name)`
  )
  if (!res.ok) throw new Error(`Drive list failed: ${res.status}`)
  const data = (await res.json()) as { files: { id: string; name: string }[] }
  return data.files ?? []
}

/** Create a file in app data folder (metadata + content). */
async function createAppDataFile(
  accessToken: string,
  name: string,
  body: string | Blob,
  mimeType: string
): Promise<string> {
  const boundary = '-------' + Math.random().toString(36).slice(2)
  const meta = JSON.stringify({ name, parents: ['appDataFolder'] })
  const isBlob = body instanceof Blob
  const content = isBlob ? body : new Blob([body], { type: mimeType })
  const part1 = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
  const part2 = `\r\n--${boundary}--`
  const blob = new Blob(
    [part1, content, part2],
    { type: `multipart/related; boundary=${boundary}` }
  )
  const res = await driveFetch(accessToken, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: { 'Content-Type': blob.type },
    body: blob,
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Drive create failed: ${res.status} ${err}`)
  }
  const data = (await res.json()) as { id: string }
  return data.id
}

/** Update an existing file (full replace). */
async function updateAppDataFile(
  accessToken: string,
  fileId: string,
  body: string | Blob,
  mimeType: string
): Promise<void> {
  const res = await driveFetch(
    accessToken,
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': mimeType },
      body: body instanceof Blob ? body : new Blob([body], { type: mimeType }),
    }
  )
  if (!res.ok) throw new Error(`Drive update failed: ${res.status}`)
}

/** Get file content. */
async function getAppDataFileContent(accessToken: string, fileId: string): Promise<Blob> {
  const res = await driveFetch(
    accessToken,
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`
  )
  if (!res.ok) throw new Error(`Drive get failed: ${res.status}`)
  return res.blob()
}

/** Delete a file. */
async function deleteAppDataFile(accessToken: string, fileId: string): Promise<void> {
  const res = await driveFetch(accessToken, `https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
  })
  if (res.status !== 204 && res.status !== 404) throw new Error(`Drive delete failed: ${res.status}`)
}

const LAST_SYNC_KEY = 'inkarc-last-synced'
const SYNC_STATUS_KEY = 'inkarc-sync-status'

export type SyncStatus = {
  lastSuccessAt: string | null
  lastFailureAt: string | null
  lastFailureMessage: string | null
}

function getSyncStatusRaw(): SyncStatus {
  try {
    const raw = localStorage.getItem(SYNC_STATUS_KEY)
    if (!raw) return { lastSuccessAt: null, lastFailureAt: null, lastFailureMessage: null }
    const data = JSON.parse(raw) as SyncStatus
    return {
      lastSuccessAt: data.lastSuccessAt ?? null,
      lastFailureAt: data.lastFailureAt ?? null,
      lastFailureMessage: data.lastFailureMessage ?? null,
    }
  } catch {
    return { lastSuccessAt: null, lastFailureAt: null, lastFailureMessage: null }
  }
}

export function getSyncStatus(): SyncStatus {
  return getSyncStatusRaw()
}

export function getLastSyncedAt(): string | null {
  return getSyncStatusRaw().lastSuccessAt ?? localStorage.getItem(LAST_SYNC_KEY)
}

/** Call when sync (upload or download) fails so status shows last failure. */
export function setLastSyncFailure(message: string): void {
  const at = new Date().toISOString()
  const status = getSyncStatusRaw()
  localStorage.setItem(
    SYNC_STATUS_KEY,
    JSON.stringify({ ...status, lastFailureAt: at, lastFailureMessage: message })
  )
}

function setLastSyncedAt(): void {
  const at = new Date().toISOString()
  localStorage.setItem(LAST_SYNC_KEY, at)
  const status = getSyncStatusRaw()
  localStorage.setItem(
    SYNC_STATUS_KEY,
    JSON.stringify({ ...status, lastSuccessAt: at, lastFailureAt: null, lastFailureMessage: null })
  )
}

/** Upload full sync payload (data + all PDFs). */
export async function uploadToDrive(accessToken: string): Promise<void> {
  const files = await listAppDataFiles(accessToken)
  const dataFile = files.find((f) => f.name === DATA_FILE_NAME)
  const payload = getSyncPayload()
  const payloadStr = JSON.stringify(payload)

  if (dataFile) {
    await updateAppDataFile(accessToken, dataFile.id, payloadStr, 'application/json')
  } else {
    await createAppDataFile(accessToken, DATA_FILE_NAME, payloadStr, 'application/json')
  }

  const pdfIds = [...new Set(getArticles().map((a) => a.pdfStorageId).filter(Boolean))] as string[]
  const existingPdfNames = new Set(files.filter((f) => f.name.startsWith(PDF_PREFIX)).map((f) => f.name))

  for (const id of pdfIds) {
    const blob = await getPdf(id)
    if (!blob) continue
    const name = PDF_PREFIX + id
    const existing = files.find((f) => f.name === name)
    if (existing) {
      await updateAppDataFile(accessToken, existing.id, blob, 'application/pdf')
    } else {
      await createAppDataFile(accessToken, name, blob, 'application/pdf')
    }
  }

  for (const f of files) {
    if (f.name.startsWith(PDF_PREFIX) && !pdfIds.includes(f.name.slice(PDF_PREFIX.length))) {
      await deleteAppDataFile(accessToken, f.id)
    }
  }
  setLastSyncedAt()
}

/** Download from Drive and replace local data + PDFs. */
export async function downloadFromDrive(accessToken: string): Promise<void> {
  const files = await listAppDataFiles(accessToken)
  const dataFile = files.find((f) => f.name === DATA_FILE_NAME)
  if (!dataFile) throw new Error('No InkArc data found on Drive. Upload from this or another device first.')

  const blob = await getAppDataFileContent(accessToken, dataFile.id)
  const text = await blob.text()
  const payload = JSON.parse(text) as SyncPayload
  loadSyncPayload(payload)

  await deletePdfDatabase()
  const pdfFiles = files.filter((f) => f.name.startsWith(PDF_PREFIX))
  for (const f of pdfFiles) {
    const id = f.name.slice(PDF_PREFIX.length)
    const pdfBlob = await getAppDataFileContent(accessToken, f.id)
    await savePdf(id, pdfBlob)
  }
  setLastSyncedAt()
}
