import { spawnSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { hashPassword } from "../lib/passwords.js"
import { sealSecret } from "../lib/credential-crypto.js"
import { SERVICE_ACCOUNT_EMAIL } from "../lib/sheet-ids.js"

function arg(name) {
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : ""
}

const artifact = resolve(arg("--artifact"))
const keyPath = resolve(arg("--key"))
const adminPassword = arg("--admin-password")
const output = resolve(arg("--out") || "Longtail-Workspace-Setup.exe")
if (!artifact || !keyPath || !adminPassword) {
  console.error("Usage: node scripts/package-with-key.mjs --artifact longtail-keyless.zip --key /path/service-account.json --admin-password '...' --out ./Longtail-Workspace-Setup.exe")
  process.exit(2)
}
const account = JSON.parse(readFileSync(keyPath, "utf8"))
if (account.client_email !== SERVICE_ACCOUNT_EMAIL || !String(account.private_key || "").includes("BEGIN PRIVATE KEY")) {
  console.error("The JSON is not the expected service account.")
  process.exit(1)
}
if (spawnSync("makensis", ["-VERSION"], { stdio: "ignore" }).status !== 0) {
  console.error("Install NSIS on Ubuntu first: sudo apt-get update && sudo apt-get install -y nsis")
  process.exit(1)
}
const stage = mkdtempSync(join(tmpdir(), "longtail-package-"))
try {
  if (spawnSync("unzip", ["-q", artifact, "-d", stage], { stdio: "inherit" }).status !== 0) process.exit(1)
  const parts = sealSecret(JSON.stringify(account))
  writeFileSync(join(stage, "lib", "credential-parts.js"), `export const sealed = ${JSON.stringify(parts)}\n`)
  const owner = hashPassword(adminPassword)
  writeFileSync(join(stage, "lib", "owner-seed.js"), `export const ownerSeed = ${JSON.stringify({ username: "parnian", ...owner })}\n`)
  const packed = join(stage, "Longtail-Workspace-Setup.exe")
  if (spawnSync("makensis", [join(stage, "setup.nsi")], { cwd: stage, stdio: "inherit" }).status !== 0) process.exit(1)
  mkdirSync(dirname(output), { recursive: true })
  copyFileSync(packed, output)
  console.log(output)
} finally {
  rmSync(stage, { recursive: true, force: true })
}
