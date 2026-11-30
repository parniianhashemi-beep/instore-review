const full = { merchantRead: true, merchantWrite: true, contractRead: true, settings: true }

export const mockUsers = [
  { username: "parnian", password: "parnian", owner: true, active: true, permissions: full },
  { username: "sara", password: "sara", owner: false, active: true, permissions: { merchantRead: true, merchantWrite: false, contractRead: false, settings: false } },
  { username: "reza", password: "reza", owner: false, active: true, permissions: { merchantRead: false, merchantWrite: false, contractRead: true, settings: false } },
]

export function mockPolicy(username) {
  const user = mockUsers.find((item) => item.username === String(username || "").trim().toLowerCase())
  if (!user?.active) return null
  return { active: true, owner: user.owner, permissions: { ...user.permissions } }
}

export function mockLogin(username, password) {
  const user = mockUsers.find((item) => item.username === String(username || "").trim().toLowerCase())
  if (!user || user.password !== String(password || "") || !user.active) return null
  return mockPolicy(user.username)
}
