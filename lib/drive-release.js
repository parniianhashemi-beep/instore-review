import { readFileSync } from "node:fs"
import { googleDriveAccessToken } from "./google-sheets-auth.js"
import { DRIVE_UPDATE_FOLDER_NAME } from "./sheet-ids.js"

let folderId = ""

function silent(error) {
  const status = Number(error?.status || 0)
  const text = String(error?.message || error?.code || "")
  return error?.code === "DRIVE_UNAVAILABLE" || status === 401 || status === 403 || /DRIVE_UNAVAILABLE|accessNotConfigured|SERVICE_DISABLED/.test(text)
}

async function driveJson(url, token) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
  const text = await response.text()
  if (!response.ok) {
    const error = new Error(text.slice(0, 180))
    error.status = response.status
    if (response.status === 403 || response.status === 401 || /accessNotConfigured|SERVICE_DISABLED/.test(text)) error.code = "DRIVE_UNAVAILABLE"
    throw error
  }
  return text ? JSON.parse(text) : {}
}

async function folder(token) {
  if (folderId) return folderId
  const query = encodeURIComponent(`name = '${DRIVE_UPDATE_FOLDER_NAME.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`)
  const listed = await driveJson(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=5`, token)
  folderId = listed.files?.[0]?.id || ""
  return folderId
}

export function localVersion() {
  return JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version
}

export function isNewer(remote, local) {
  const left = String(remote || "").split(".").map((part) => Number(part) || 0)
  const right = String(local || "").split(".").map((part) => Number(part) || 0)
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) return left[index] > right[index]
  }
  return false
}

export async function publishedRelease() {
  if (process.env.LONGTAIL_MOCK === "1") return null
  try {
    const token = await googleDriveAccessToken()
    if (!token) return null
    const parent = await folder(token)
    if (!parent) return null
    const query = encodeURIComponent(`name = 'manifest.json' and '${parent}' in parents and trashed = false`)
    const listed = await driveJson(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=1`, token)
    const fileId = listed.files?.[0]?.id
    if (!fileId) return null
    const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, { headers: { Authorization: `Bearer ${token}` } })
    if (!response.ok) {
      const error = new Error("DRIVE_UNAVAILABLE")
      error.status = response.status
      error.code = response.status === 403 ? "DRIVE_UNAVAILABLE" : ""
      throw error
    }
    const manifest = await response.json()
    if (!manifest?.version) return null
    return { version: String(manifest.version), fileName: String(manifest.fileName || "") }
  } catch (error) {
    if (silent(error)) return null
    return null
  }
}
