import { createHmac, timingSafeEqual } from "node:crypto"
import { userPolicy } from "./user-access.js"

const COOKIE = "instore-review-session"
const SESSION_MS = 12 * 60 * 60 * 1000

function secret() {
  const value = String(process.env.APP_SESSION_SECRET || "")
  if (value.length < 32) return ""
  return value
}

function signature(value, key) {
  return createHmac("sha256", key).update(value).digest("base64url")
}

function cookieValue(request) {
  const raw = request.headers.get("cookie") || ""
  for (const part of raw.split(";")) {
    const index = part.indexOf("=")
    if (index < 0 || part.slice(0, index).trim() !== COOKIE) continue
    try { return decodeURIComponent(part.slice(index + 1).trim()) }
    catch { return "" }
  }
  return ""
}

export function createSessionCookie(email, { secure = true } = {}) {
  const key = secret()
  if (!key) throw new Error("کلید نشست روی میزبان تنظیم نشده است.")
  const iat = Date.now()
  const payload = Buffer.from(JSON.stringify({ email, iat, exp: iat + SESSION_MS })).toString("base64url")
  const token = `${payload}.${signature(payload, key)}`
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; ${secure ? "Secure; " : ""}SameSite=Lax; Max-Age=${Math.floor(SESSION_MS / 1000)}`
}

export function clearSessionCookie(secure = true) {
  return `${COOKIE}=; Path=/; HttpOnly; ${secure ? "Secure; " : ""}SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
}

export function readSession(request) {
  const key = secret()
  const token = cookieValue(request)
  if (!key || !token) return null
  const separator = token.lastIndexOf(".")
  if (separator < 1) return null
  const payload = token.slice(0, separator)
  const supplied = Buffer.from(token.slice(separator + 1))
  const expected = Buffer.from(signature(payload, key))
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    const email = String(data.email || "").toLowerCase()
    if (!email || !Number.isFinite(data.exp) || data.exp <= Date.now()) return null
    const policy = userPolicy(email)
    if (!policy?.active || (policy.revokedAt && !(data.iat > policy.revokedAt))) return null
    return { email, sub: email, kind: "person", policy }
  } catch {
    return null
  }
}

function loopbackRequest(request) {
  try {
    const hostname = new URL(request.url).hostname.toLowerCase()
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]"
  } catch {
    return false
  }
}

export async function reviewerSession(request) {
  const session = readSession(request)
  if (session) return session
  if (process.env.LONGTAIL_MOCK === "1") return null
  if (process.env.NODE_ENV !== "development" || process.env.APP_USER_ACCESS_FILE ||
      cookieValue(request) || !loopbackRequest(request)) return null
  try {
    const { getIdentity } = await import("../cursor/identity.js")
    const identity = await getIdentity(request)
    if (identity.verified && identity.simulated && identity.kind === "person") {
      return { email: identity.email || "local", sub: identity.sub || "local", kind: "person" }
    }
  } catch {
    return null
  }
  return null
}
