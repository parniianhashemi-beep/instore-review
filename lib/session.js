import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { loadPolicy } from "./user-access.js"

const COOKIE = "instore-review-session"
const SESSION_MS = 12 * 60 * 60 * 1000

function secret() {
  if (String(process.env.APP_SESSION_SECRET || "").length >= 32) return process.env.APP_SESSION_SECRET
  const dir = process.platform === "win32"
    ? join(process.env.LOCALAPPDATA || homedir(), "Longtail Workspace")
    : join(homedir(), ".longtail-workspace")
  mkdirSync(dir, { recursive: true })
  const file = join(dir, "session.key")
  try {
    const existing = readFileSync(file, "utf8").trim()
    if (existing.length >= 32) {
      process.env.APP_SESSION_SECRET = existing
      return existing
    }
  } catch { /* create it */ }
  const created = randomBytes(32).toString("base64url")
  writeFileSync(file, created, { mode: 0o600 })
  process.env.APP_SESSION_SECRET = created
  return created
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

export function createSessionCookie(username, { secure = true, sessionVersion = 1 } = {}) {
  const key = secret()
  const iat = Date.now()
  const payload = Buffer.from(JSON.stringify({
    username: String(username || "").toLowerCase(),
    sv: Number(sessionVersion) || 1,
    iat,
    exp: iat + SESSION_MS,
  })).toString("base64url")
  return `${COOKIE}=${encodeURIComponent(`${payload}.${signature(payload, key)}`)}; Path=/; HttpOnly; ${secure ? "Secure; " : ""}SameSite=Lax; Max-Age=${Math.floor(SESSION_MS / 1000)}`
}

export function clearSessionCookie(secure = true) {
  return `${COOKIE}=; Path=/; HttpOnly; ${secure ? "Secure; " : ""}SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`
}

export function readClaims(request) {
  const key = secret()
  const token = cookieValue(request)
  if (!token) return null
  const separator = token.lastIndexOf(".")
  if (separator < 1) return null
  const payload = token.slice(0, separator)
  const supplied = Buffer.from(token.slice(separator + 1))
  const expected = Buffer.from(signature(payload, key))
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
    const username = String(data.username || data.email || "").toLowerCase()
    if (!username || !Number.isFinite(data.exp) || data.exp <= Date.now()) return null
    return { username, sv: Number(data.sv) || 0 }
  } catch {
    return null
  }
}

export async function loadIdentity(request) {
  const claims = readClaims(request)
  if (!claims) return null
  const policy = await loadPolicy(claims.username)
  if (!policy?.active || Number(policy.sessionVersion || 1) !== claims.sv) return null
  return { email: claims.username, username: claims.username, sub: claims.username, kind: "person", policy }
}

export async function reviewerSession(request) {
  return loadIdentity(request)
}
