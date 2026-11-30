import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import path from "node:path"

const bundle = path.resolve(process.argv[2] || "")
if (!bundle || process.argv.length < 3) {
  console.error("Usage: node scripts/smoke-desktop.mjs <bundle-dir>")
  process.exit(2)
}

for (const name of ["hub.html", "index.html", "package.json", "desktop/server.mjs"]) {
  const file = path.join(bundle, name)
  if (!existsSync(file)) {
    console.error("Bundle is missing " + file)
    process.exit(1)
  }
}

const node = existsSync(path.join(bundle, "node.exe")) ? path.join(bundle, "node.exe") : process.execPath
const port = String(process.env.SMOKE_PORT || "4183")
const child = spawn(node, [path.join("desktop", "server.mjs")], {
  cwd: bundle,
  env: {
    ...process.env,
    PORT: port,
    LONGTAIL_MOCK: "1",
    LONGTAIL_DESKTOP: "1",
    NODE_ENV: "production",
    NO_PROXY: "127.0.0.1,localhost",
    no_proxy: "127.0.0.1,localhost",
  },
  stdio: ["ignore", "pipe", "pipe"],
})

let log = ""
child.stdout.on("data", (chunk) => { log += chunk })
child.stderr.on("data", (chunk) => { log += chunk })

const deadline = Date.now() + 20000
let status = 0
let body = ""
while (Date.now() < deadline) {
  if (child.exitCode != null) break
  try {
    const response = await fetch("http://127.0.0.1:" + port + "/", { redirect: "manual" })
    status = response.status
    body = await response.text()
    break
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
}

try { child.kill() } catch { /* already gone */ }

if (status !== 200 || !body.includes("<title>Longtail Workspace</title>")) {
  console.error("GET / from the bundle was " + status)
  console.error(log.slice(-2000))
  process.exit(1)
}
console.log("desktop bundle GET / 200")
