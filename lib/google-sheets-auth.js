import crypto from "node:crypto"
import { installSheetTransport } from "./sheet-transport.js"
import { loadServiceAccount } from "./credential.js"
import { SERVICE_ACCOUNT_EMAIL } from "./sheet-ids.js"

installSheetTransport()

const tokenCache = new Map()

function fail(message, status = 503) {
  const error = new Error(message)
  error.status = status
  throw error
}

function b64url(value) {
  return Buffer.from(value).toString("base64url")
}

async function fetchToken(scope) {
  const now = Math.floor(Date.now() / 1000)
  const key = await loadServiceAccount()
  if (key.client_email !== SERVICE_ACCOUNT_EMAIL) fail("کلید سرویس برای این حساب نیست.")
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  const claim = b64url(JSON.stringify({
    iss: key.client_email,
    scope,
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }))
  const signing = `${header}.${claim}`
  const signature = crypto.createSign("RSA-SHA256").update(signing).sign(key.private_key)
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${signing}.${b64url(signature)}`,
    }),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || !payload.access_token) {
    const reason = payload.error_description || payload.error || ""
    if (/accessNotConfigured|SERVICE_DISABLED|drive/i.test(String(reason)) && scope.includes("drive")) {
      const error = new Error("DRIVE_UNAVAILABLE")
      error.code = "DRIVE_UNAVAILABLE"
      error.status = 403
      throw error
    }
    fail("ورود سرویس به Google ناموفق بود.")
  }
  tokenCache.set(scope, { value: payload.access_token, exp: now + Number(payload.expires_in || 3600) })
  return payload.access_token
}

export async function googleSheetsAccessToken() {
  if (process.env.LONGTAIL_MOCK === "1") return "longtail-mock"
  const scope = "https://www.googleapis.com/auth/spreadsheets"
  const now = Math.floor(Date.now() / 1000)
  const cached = tokenCache.get(scope)
  if (cached && cached.exp > now + 60) return cached.value
  return fetchToken(scope)
}

export async function googleDriveAccessToken() {
  if (process.env.LONGTAIL_MOCK === "1") return ""
  const scope = "https://www.googleapis.com/auth/drive.readonly"
  const now = Math.floor(Date.now() / 1000)
  const cached = tokenCache.get(scope)
  if (cached && cached.exp > now + 60) return cached.value
  return fetchToken(scope)
}
