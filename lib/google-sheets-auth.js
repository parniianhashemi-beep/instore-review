import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { installSheetTransport } from "./sheet-transport.js"

installSheetTransport()

const ACCOUNT = "general-service-account@turing-clock-510312-s9.iam.gserviceaccount.com"
const tokenCache = new Map()

function fail(message) {
  const error = new Error(message)
  error.status = 503
  throw error
}

function loadKey() {
  const raw = (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || "").trim()
  let key
  if (raw) {
    try {
      key = JSON.parse(raw)
    } catch {
      fail("کلید سرویس خوانده نشد.")
    }
  } else {
    const file = path.join(process.cwd(), "service-account.json")
    if (!fs.existsSync(file)) fail("کلید سرویس روی سرور نیست.")
    try {
      key = JSON.parse(fs.readFileSync(file, "utf8"))
    } catch {
      fail("کلید سرویس خوانده نشد.")
    }
  }
  const expectedAccount = String(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || ACCOUNT).trim()
  if (key.client_email !== expectedAccount || !String(key.private_key || "").includes("BEGIN PRIVATE KEY")) {
    fail("کلید سرویس برای این حساب نیست.")
  }
  return key
}

function b64url(value) {
  return Buffer.from(value).toString("base64url")
}

export async function googleSheetsAccessToken({ readOnly = false } = {}) {
  if (process.env.LONGTAIL_MOCK === "1" || process.env.LONGTAIL_SCRIPT_URL) return "longtail-transport"
  const now = Math.floor(Date.now() / 1000)
  const scope = "https://www.googleapis.com/auth/spreadsheets" + (readOnly ? ".readonly" : "")
  const cached = tokenCache.get(scope)
  if (cached && cached.exp > now + 60) return cached.value
  const key = loadKey()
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
  const assertion = `${signing}.${b64url(signature)}`
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || !payload.access_token) fail("ورود سرویس به شیت ناموفق بود.")
  tokenCache.set(scope, { value: payload.access_token, exp: now + Number(payload.expires_in || 3600) })
  return payload.access_token
}
