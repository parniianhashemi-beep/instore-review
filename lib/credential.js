import { spawn } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { openSecret } from "./credential-crypto.js"
import { sealed } from "./credential-parts.js"
import { SERVICE_ACCOUNT_EMAIL } from "./sheet-ids.js"

let cached = null

function dataDir() {
  if (process.platform === "win32") {
    return join(process.env.LOCALAPPDATA || homedir(), "Longtail Workspace")
  }
  return join(homedir(), ".longtail-workspace")
}

function launcher() {
  const beside = join(dirname(process.execPath), "Longtail.exe")
  const local = join(process.cwd(), "Longtail.exe")
  return process.platform === "win32" ? beside : local
}

function runLauncher(args, input) {
  return new Promise((resolve) => {
    const child = spawn(launcher(), args, { stdio: ["pipe", "pipe", "ignore"], windowsHide: true })
    const chunks = []
    child.stdout.on("data", (chunk) => chunks.push(chunk))
    child.on("error", () => resolve(null))
    child.on("exit", (code) => resolve(code === 0 ? Buffer.concat(chunks) : null))
    if (input) child.stdin.end(input)
    else child.stdin.end()
  })
}

function plaintextFromParts() {
  if (!sealed) {
    const error = new Error("این نصب کلید شیت ندارد. نصب‌کننده باید با اسکریپت محلی کلید ساخته شده باشد.")
    error.status = 503
    throw error
  }
  let parsed
  try {
    parsed = JSON.parse(openSecret(sealed))
  } catch {
    const error = new Error("کلید داخل نصب‌کننده باز نشد.")
    error.status = 503
    throw error
  }
  if (parsed?.client_email !== SERVICE_ACCOUNT_EMAIL || !String(parsed.private_key || "").includes("BEGIN PRIVATE KEY")) {
    const error = new Error("کلید داخل نصب‌کننده برای حساب سرویس این برنامه نیست.")
    error.status = 503
    throw error
  }
  return parsed
}

export async function loadServiceAccount() {
  if (cached) return cached
  const tag = sealed ? createHash("sha256").update(sealed.join("")).digest("hex") : ""
  const dir = dataDir()
  const blobPath = join(dir, "auth.bin")
  const tagPath = join(dir, "auth.tag")
  if (process.platform === "win32" && tag) {
    try {
      if (readFileSync(tagPath, "utf8").trim() === tag) {
        const raw = await runLauncher(["--unprotect"])
        if (raw?.length) {
          cached = JSON.parse(raw.toString("utf8"))
          return cached
        }
      }
    } catch {
      /* fall through to the sealed parts */
    }
  }
  const account = plaintextFromParts()
  cached = account
  if (process.platform === "win32" && tag) {
    mkdirSync(dir, { recursive: true })
    await runLauncher(["--protect", tagPath], Buffer.from(JSON.stringify(account), "utf8"))
    try { writeFileSync(tagPath, tag, { mode: 0o600 }) } catch { /* fingerprint only */ }
  }
  return account
}
