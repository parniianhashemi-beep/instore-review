import { pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto"

const ITERATIONS = 120000

export function hashPassword(password, salt = randomBytes(16).toString("base64url")) {
  const hash = pbkdf2Sync(String(password), salt, ITERATIONS, 32, "sha256").toString("base64url")
  return { hash, salt, iterations: ITERATIONS }
}

export function verifyPassword(password, stored) {
  if (!stored?.hash || !stored?.salt) return false
  const iterations = Number(stored.iterations) || ITERATIONS
  const actual = pbkdf2Sync(String(password), stored.salt, iterations, 32, "sha256")
  const expected = Buffer.from(stored.hash, "base64url")
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
