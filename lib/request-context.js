import { AsyncLocalStorage } from "node:async_hooks"

export const requestContext = new AsyncLocalStorage()

export function runWithSession(session, action) {
  return requestContext.run(session || {}, action)
}

export function currentSession() {
  return requestContext.getStore() || null
}
