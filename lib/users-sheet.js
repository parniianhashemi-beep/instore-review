import { googleSheetsAccessToken } from "./google-sheets-auth.js"
import { ownerSeed } from "./owner-seed.js"
import { hashPassword, verifyPassword } from "./passwords.js"
import { fullPermissions, normalizePermissions } from "./permissions.js"
import { GENERAL_SHEET_ID, USERS_TAB } from "./sheet-ids.js"

const HEADERS = ["username", "displayName", "passwordHash", "salt", "iterations", "active", "owner", "merchantRead", "merchantWrite", "namingRead", "namingWrite", "contractRead", "settings", "sessionVersion", "updatedAt"]

function flag(value) {
  const text = String(value ?? "").trim().toLowerCase()
  return text === "true" || text === "1" || text === "yes"
}

async function api(path, options = {}) {
  const token = await googleSheetsAccessToken()
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${GENERAL_SHEET_ID}${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(options.headers || {}) },
  })
  const text = await response.text()
  const payload = text ? JSON.parse(text) : {}
  if (!response.ok) {
    const error = new Error(payload.error?.message || "شیت کاربران خوانده نشد.")
    error.status = response.status
    throw error
  }
  return payload
}

function rowToUser(row) {
  const record = Object.fromEntries(HEADERS.map((name, index) => [name, row[index] ?? ""]))
  const permissions = normalizePermissions({
    merchantRead: flag(record.merchantRead),
    merchantWrite: flag(record.merchantWrite),
    namingRead: record.namingRead === "" ? undefined : flag(record.namingRead),
    namingWrite: record.namingWrite === "" ? undefined : flag(record.namingWrite),
    contractRead: flag(record.contractRead),
    settings: flag(record.settings),
  })
  return {
    username: String(record.username || "").trim().toLowerCase(),
    displayName: String(record.displayName || ""),
    passwordHash: String(record.passwordHash || ""),
    salt: String(record.salt || ""),
    iterations: Number(record.iterations) || 0,
    active: flag(record.active),
    owner: flag(record.owner),
    permissions: flag(record.owner) ? { ...fullPermissions } : permissions,
    sessionVersion: Number(record.sessionVersion) || 1,
  }
}

function userToRow(user) {
  const permissions = user.owner ? fullPermissions : user.permissions
  return [
    user.username,
    user.displayName || user.username,
    user.passwordHash,
    user.salt,
    String(user.iterations || ""),
    user.active ? "TRUE" : "FALSE",
    user.owner ? "TRUE" : "FALSE",
    permissions.merchantRead ? "TRUE" : "FALSE",
    permissions.merchantWrite ? "TRUE" : "FALSE",
    permissions.namingRead ? "TRUE" : "FALSE",
    permissions.namingWrite ? "TRUE" : "FALSE",
    permissions.contractRead ? "TRUE" : "FALSE",
    permissions.settings ? "TRUE" : "FALSE",
    String(user.sessionVersion || 1),
    new Date().toISOString(),
  ]
}

let ready = null
export async function ensureUsersTab() {
  if (!ready) ready = ensureUsersTabNow().catch((error) => { ready = null; throw error })
  return ready
}

async function ensureUsersTabNow() {
  const meta = await api("?fields=sheets.properties(title,sheetId)")
  const titles = (meta.sheets || []).map((sheet) => sheet.properties?.title)
  if (!titles.includes(USERS_TAB)) {
    await api(":batchUpdate", { method: "POST", body: JSON.stringify({ requests: [{ addSheet: { properties: { title: USERS_TAB } } }] }) })
  }
  const header = await api(`/values/${encodeURIComponent(`'${USERS_TAB}'!A1:O1`)}?valueRenderOption=FORMATTED_VALUE`)
  const current = header.values?.[0] || []
  if (HEADERS.some((name, index) => current[index] !== name)) {
    await api(`/values/${encodeURIComponent(`'${USERS_TAB}'!A1:O1`)}?valueInputOption=RAW`, {
      method: "PUT",
      body: JSON.stringify({ values: [HEADERS] }),
    })
  }
  if (ownerSeed?.username && ownerSeed.hash) {
    const users = await readUsers()
    if (!users.some((user) => user.owner)) {
      await writeUsers([...users, {
        username: ownerSeed.username,
        displayName: "ادمین کل",
        passwordHash: ownerSeed.hash,
        salt: ownerSeed.salt,
        iterations: ownerSeed.iterations,
        active: true,
        owner: true,
        permissions: { ...fullPermissions },
        sessionVersion: 1,
      }])
    }
  }
}

async function readUsers() {
  const payload = await api(`/values/${encodeURIComponent(`'${USERS_TAB}'!A2:O`)}?valueRenderOption=FORMATTED_VALUE`)
  return (payload.values || []).map(rowToUser).filter((user) => user.username)
}

async function writeUsers(users) {
  await api(`/values/${encodeURIComponent(`'${USERS_TAB}'!A2:O`)}:clear`, { method: "POST", body: "{}" })
  if (!users.length) return
  await api(`/values/${encodeURIComponent(`'${USERS_TAB}'!A2:O${users.length + 1}`)}?valueInputOption=RAW`, {
    method: "PUT",
    body: JSON.stringify({ values: users.map(userToRow) }),
  })
}

export async function authenticateUser(username, password) {
  await ensureUsersTab()
  const user = (await readUsers()).find((item) => item.username === String(username || "").trim().toLowerCase())
  if (!user?.active || !verifyPassword(password, user)) return null
  return user
}

export async function findUser(username) {
  await ensureUsersTab()
  return (await readUsers()).find((item) => item.username === String(username || "").trim().toLowerCase()) || null
}

export async function listSheetUsers() {
  await ensureUsersTab()
  return (await readUsers()).map((user) => ({
    username: user.username,
    email: user.username,
    displayName: user.displayName,
    active: user.active,
    owner: user.owner,
    permissions: user.permissions,
    sessionVersion: user.sessionVersion,
  }))
}

export async function saveSheetUser(body) {
  await ensureUsersTab()
  const users = await readUsers()
  const username = String(body.username || body.email || "").trim().toLowerCase()
  if (!/^[a-z0-9._-]{2,64}$/.test(username)) {
    const error = new Error("نام کاربری معتبر نیست.")
    error.status = 400
    throw error
  }
  const current = users.find((user) => user.username === username)
  if (current?.owner && body.active === false) {
    const error = new Error("ادمین کل را نمی‌توان غیرفعال کرد.")
    error.status = 409
    throw error
  }
  const permissions = normalizePermissions(body.permissions || {})
  if ((body.permissions?.merchantWrite && !permissions.merchantRead) || (body.permissions?.namingWrite && !permissions.namingRead)) {
    const error = new Error("دسترسی نوشتن بدون مشاهده مجاز نیست.")
    error.status = 400
    throw error
  }
  let password = current ? { hash: current.passwordHash, salt: current.salt, iterations: current.iterations } : null
  if (body.password) password = hashPassword(body.password)
  if (!password?.hash) {
    const error = new Error("برای کاربر جدید رمز لازم است.")
    error.status = 400
    throw error
  }
  const next = {
    username,
    displayName: body.displayName || current?.displayName || username,
    passwordHash: password.hash,
    salt: password.salt,
    iterations: password.iterations,
    active: current?.owner ? true : body.active !== false,
    owner: Boolean(current?.owner),
    permissions: current?.owner ? { ...fullPermissions } : permissions,
    sessionVersion: current ? current.sessionVersion + (body.password || body.active === false ? 1 : 0) : 1,
  }
  const rest = users.filter((user) => user.username !== username)
  await writeUsers([...rest, next].sort((a, b) => a.username.localeCompare(b.username)))
  return next
}
