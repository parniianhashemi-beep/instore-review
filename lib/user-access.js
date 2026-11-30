import { mockList, mockPolicy, mockSave } from "./mock-users.js"
import { findUser, listSheetUsers, saveSheetUser } from "./users-sheet.js"

export async function loadPolicy(username) {
  if (process.env.LONGTAIL_MOCK === "1") return mockPolicy(username)
  const user = await findUser(username)
  if (!user?.active) return null
  return { active: true, owner: user.owner, sessionVersion: user.sessionVersion, permissions: user.permissions }
}

export async function listUsers() {
  if (process.env.LONGTAIL_MOCK === "1") return { editable: true, users: mockList() }
  const users = await listSheetUsers()
  return { editable: true, users }
}

export async function updateUser(body) {
  if (process.env.LONGTAIL_MOCK === "1") return mockSave(body)
  await saveSheetUser(body)
  return 200
}
