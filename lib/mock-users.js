import { fullPermissions, normalizePermissions } from "./permissions.js"

const full = { ...fullPermissions }
const users = [
  { username: "parnian", password: "parnian", owner: true, active: true, sessionVersion: 1, permissions: full },
  { username: "sara", password: "sara", owner: false, active: true, sessionVersion: 1, permissions: normalizePermissions({ merchantRead: true, merchantWrite: false, contractRead: false, settings: false }) },
  { username: "reza", password: "reza", owner: false, active: true, sessionVersion: 1, permissions: normalizePermissions({ merchantRead: false, contractRead: true }) },
]

function policy(user) {
  if (!user?.active) return null
  return {
    active: true,
    owner: user.owner,
    sessionVersion: user.sessionVersion,
    permissions: user.owner ? { ...fullPermissions } : { ...user.permissions },
  }
}

export function mockPolicy(username) {
  return policy(users.find((item) => item.username === String(username || "").trim().toLowerCase()))
}

export function mockLogin(username, password) {
  const user = users.find((item) => item.username === String(username || "").trim().toLowerCase())
  if (!user || user.password !== String(password || "")) return null
  return policy(user)
}

export function mockList() {
  return users.map((user) => ({ username: user.username, email: user.username, active: user.active, owner: user.owner, permissions: user.owner ? { ...fullPermissions } : { ...user.permissions }, sessionVersion: user.sessionVersion }))
}

export function mockSave(body) {
  const username = String(body.username || body.email || "").trim().toLowerCase()
  if (!/^[a-z0-9._-]{2,64}$/.test(username)) return 400
  const current = users.find((item) => item.username === username)
  if (current?.owner && body.active === false) return 409
  const permissions = normalizePermissions(body.permissions || {})
  if (!current && !body.password) return 400
  const next = {
    username,
    password: body.password || current.password,
    owner: Boolean(current?.owner),
    active: current?.owner ? true : body.active !== false,
    sessionVersion: (current?.sessionVersion || 1) + (!current || body.password || body.active === false ? 1 : 0),
    permissions: current?.owner ? { ...fullPermissions } : permissions,
  }
  if (current) Object.assign(current, next)
  else users.push(next)
  return 200
}
