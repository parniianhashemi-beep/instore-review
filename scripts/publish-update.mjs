import { createSign, randomBytes } from "node:crypto"
import { readFileSync } from "node:fs"
import { basename, resolve } from "node:path"
import { createHash } from "node:crypto"
import { DRIVE_UPDATE_FOLDER_NAME, SERVICE_ACCOUNT_EMAIL } from "../lib/sheet-ids.js"

function arg(name) {
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : ""
}

const keyPath = resolve(arg("--key"))
const installer = resolve(arg("--installer"))
const version = arg("--version") || JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version
if (!keyPath || !installer) {
  console.error("Usage: node scripts/publish-update.mjs --key /path/service-account.json --installer ./Longtail-Workspace-Setup.exe [--version 0.2.0]")
  process.exit(2)
}
const account = JSON.parse(readFileSync(keyPath, "utf8"))
if (account.client_email !== SERVICE_ACCOUNT_EMAIL) {
  console.error("The JSON is not the expected service account.")
  process.exit(1)
}

function b64url(value) { return Buffer.from(value).toString("base64url") }
async function token() {
  const now = Math.floor(Date.now() / 1000)
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  const claim = b64url(JSON.stringify({
    iss: account.client_email,
    scope: "https://www.googleapis.com/auth/drive",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }))
  const signing = `${header}.${claim}`
  const signature = createSign("RSA-SHA256").update(signing).sign(account.private_key)
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${signing}.${b64url(signature)}` }),
  })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error_description || payload.error || "Drive token failed")
  return payload.access_token
}
async function api(url, access, options = {}) {
  const response = await fetch(url, { ...options, headers: { Authorization: `Bearer ${access}`, ...(options.headers || {}) } })
  const text = await response.text()
  if (!response.ok) throw new Error(`${response.status} ${text.slice(0, 240)}`)
  return text ? JSON.parse(text) : {}
}
async function upload(access, parent, name, bytes, mime) {
  const query = encodeURIComponent(`name = '${name.replace(/'/g, "\\'")}' and '${parent}' in parents and trashed = false`)
  const existing = await api(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id)&pageSize=1`, access)
  const boundary = "lt" + randomBytes(8).toString("hex")
  const meta = existing.files?.[0] ? { name } : { name, parents: [parent] }
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${mime}\r\n\r\n`),
    bytes,
    Buffer.from(`\r\n--${boundary}--`),
  ])
  const target = existing.files?.[0]
    ? `https://www.googleapis.com/upload/drive/v3/files/${existing.files[0].id}?uploadType=multipart`
    : "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart"
  return api(target, access, { method: existing.files?.[0] ? "PATCH" : "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body })
}

const access = await token()
const listed = await api(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(`name = '${DRIVE_UPDATE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`)}&fields=files(id,name)&pageSize=5`, access)
const folder = listed.files?.[0]?.id
if (!folder) throw new Error(`Drive folder "${DRIVE_UPDATE_FOLDER_NAME}" was not found.`)
const bytes = readFileSync(installer)
const fileName = `LongtailWorkspace-Setup-${version}.exe`
await upload(access, folder, fileName, bytes, "application/vnd.microsoft.portable-executable")
const manifest = Buffer.from(JSON.stringify({ version, fileName, sha256: createHash("sha256").update(bytes).digest("hex") }, null, 2))
await upload(access, folder, "manifest.json", manifest, "application/json")
console.log(`Uploaded ${fileName} and manifest.json to ${DRIVE_UPDATE_FOLDER_NAME} (${basename(folder)})`)
