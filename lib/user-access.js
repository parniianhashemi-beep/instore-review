import { randomUUID } from "node:crypto"
import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { isAbsolute } from "node:path"
import { mockPolicy } from "./mock-users.js"

const emailList = name => new Set(String(process.env[name] || "").toLowerCase().split(/[\s,;]+/).filter(Boolean))

export const permissionKeys = ["merchantRead", "merchantWrite", "contractRead", "settings"]
const fullAccess = Object.freeze(Object.fromEntries(permissionKeys.map(key => [key, true])))
const validEmail = email => typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const validProfile = profile => profile && typeof profile.active === "boolean" && profile.permissions &&
  permissionKeys.every(key => typeof profile.permissions[key] === "boolean") &&
  (!profile.revokedAt || Number.isSafeInteger(profile.revokedAt))

function storePath() {
  const path = process.env.APP_USER_ACCESS_FILE || ""
  if (path && !isAbsolute(path)) throw new Error("Access file path must be absolute.")
  return path
}

function profiles(path) {
  if (!path) return new Map()
  let raw
  try { raw = readFileSync(path, "utf8") }
  catch (error) {
    if (error.code === "ENOENT") return new Map()
    throw error
  }
  const entries = JSON.parse(raw)
  if (!entries || typeof entries !== "object" || Array.isArray(entries)) throw new Error("Invalid access file.")
  const result = new Map(Object.entries(entries))
  for (const [email, profile] of result) {
    if (!validEmail(email) || email !== email.toLowerCase() || !validProfile(profile)) throw new Error("Invalid access file entry.")
  }
  return result
}

function owners() {
  return emailList("APP_ADMIN_EMAILS")
}

export function userPolicy(email) {
  if (process.env.LONGTAIL_MOCK === "1") return mockPolicy(email)
  if (owners().has(email)) return { active: true, owner: true, permissions: fullAccess }
  try {
    const profile = profiles(storePath()).get(email)
    if (profile) return { ...profile, owner: false }
    if (emailList("ALLOWED_REVIEWER_EMAILS").has(email)) {
      return { active: true, owner: false, permissions: { ...fullAccess, settings: false } }
    }
  } catch (error) {
    console.error("Could not read user access configuration:", error.code || error.name)
  }
  return null
}

export function listUsers() {
  const path = storePath()
  const managed = profiles(path)
  const emails = new Set([...owners(), ...emailList("ALLOWED_REVIEWER_EMAILS"), ...managed.keys()])
  return { editable: Boolean(path), users: [...emails].sort().map(email => ({ email, ...userPolicy(email) })) }
}

export function updateUser(body) {
  const path = storePath()
  if (!path) return 503
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""
  if (!validEmail(email) || !validProfile(body)) return 400
  if (owners().has(email)) return 409
  const domain = (process.env.APP_ORGANIZATION_DOMAIN || "").trim().toLowerCase()
  if (domain && email.split("@")[1] !== domain) return 400
  const permissions = Object.fromEntries(permissionKeys.map(key => [key, body.permissions[key]]))
  if (permissions.merchantWrite && !permissions.merchantRead) return 400
  const managed = profiles(path)
  const revokedAt = body.active ? managed.get(email)?.revokedAt || 0 : Date.now()
  managed.set(email, { active: body.active, permissions, revokedAt })
  const tmp = path + "." + randomUUID() + ".tmp"
  try {
    writeFileSync(tmp, JSON.stringify(Object.fromEntries(managed)), { flag: "wx", mode: 0o600 })
    renameSync(tmp, path)
  } finally {
    rmSync(tmp, { force: true })
  }
  return 200
}
