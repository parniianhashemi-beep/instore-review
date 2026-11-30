import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto"
import { fragA, fragB, fragC, fragD } from "./key-frags.js"

function keyFrom(salt) {
  return scryptSync([fragA, fragC, fragB, fragD].join(":"), salt, 32)
}

export function sealSecret(text) {
  const salt = randomBytes(16)
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", keyFrom(salt), iv)
  const data = Buffer.concat([cipher.update(String(text), "utf8"), cipher.final()])
  const blob = Buffer.concat([salt, iv, cipher.getAuthTag(), data]).toString("base64url")
  const size = Math.ceil(blob.length / 4)
  return [blob.slice(0, size), blob.slice(size, size * 2), blob.slice(size * 2, size * 3), blob.slice(size * 3)]
}

export function openSecret(parts) {
  if (!Array.isArray(parts) || parts.length !== 4 || parts.some((part) => typeof part !== "string")) return ""
  const raw = Buffer.from(parts.join(""), "base64url")
  if (raw.length < 44) return ""
  const salt = raw.subarray(0, 16)
  const iv = raw.subarray(16, 28)
  const tag = raw.subarray(28, 44)
  const data = raw.subarray(44)
  const decipher = createDecipheriv("aes-256-gcm", keyFrom(salt), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")
}
