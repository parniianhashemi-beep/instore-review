import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { extname, join, normalize } from "node:path"
import { fileURLToPath } from "node:url"

if (process.env.LONGTAIL_MOCK === "1") {
  process.env.CONTRACT_DUP_CHECK_SHEET_ID ??= "mock-dup"
  process.env.CONTRACT_PENDING_SHEET_ID ??= "mock-pending"
}

const root = fileURLToPath(new URL("..", import.meta.url))
const port = Number(process.env.PORT || 4173)
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2", ".svg": "image/svg+xml" }

const routes = new Map([
  ["GET /", () => import("../app/route.js")],
  ["GET /auth/session", () => import("../app/auth/session/route.js")],
  ["POST /auth/login", () => import("../app/auth/login/route.js")],
  ["POST /auth/logout", () => import("../app/auth/logout/route.js")],
  ["GET /report", () => import("../app/report/route.js")],
  ["POST /review", () => import("../app/review/route.js")],
  ["POST /review/row", () => import("../app/review/row/route.js")],
  ["POST /save", () => import("../app/save/route.js")],
  ["GET /contract-preview", () => import("../app/contract-preview/route.js")],
  ["POST /naming", () => import("../app/naming/route.js")],
  ["GET /user-management", () => import("../app/user-management/route.js")],
  ["PUT /user-management", () => import("../app/user-management/route.js")],
  ["GET /task-settings", () => import("../app/task-settings/route.js")],
  ["GET /desktop-release", () => import("../app/desktop-release/route.js")],
])

async function send(res, response) {
  const headers = {}
  response.headers.forEach((value, key) => { headers[key] = value })
  const cookies = response.headers.getSetCookie?.()
  if (cookies?.length) headers["set-cookie"] = cookies
  res.writeHead(response.status, headers)
  if (!response.body) return res.end()
  const reader = response.body.getReader()
  while (true) {
    const chunk = await reader.read()
    if (chunk.done) break
    res.write(chunk.value)
  }
  res.end()
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`)
    if (url.pathname === "/healthz") {
      res.writeHead(200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Longtail-Workspace": "1",
      })
      res.end("ok")
      return
    }
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const body = Buffer.concat(chunks)
    const request = new Request(url, { method: req.method, headers: req.headers, body: req.method === "GET" || req.method === "HEAD" ? undefined : body })
    const workspace = url.pathname.split("/").filter(Boolean)
    if (workspace[0] === "merchant-matching" || workspace[0] === "contract-review") {
      const mod = await import("../app/[...workspace]/route.js")
      return send(res, await mod.GET(request, { params: { workspace } }))
    }
    if (req.method === "GET" && (url.pathname === "/naming.html" || url.pathname === "/naming")) {
      const { loadIdentity } = await import("../lib/session.js")
      const identity = await loadIdentity(request)
      if (!identity?.policy?.permissions?.namingRead) {
        const status = identity ? 403 : 401
        res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" })
        return res.end("به این بخش دسترسی نداری.")
      }
      url.pathname = "/naming.html"
    }
    const handler = routes.get(`${req.method} ${url.pathname}`)
    if (handler) {
      const mod = await handler()
      const fn = mod[req.method] || mod.GET
      return send(res, await fn(request))
    }
    const file = normalize(join(root, url.pathname === "/naming" ? "public/naming.html" : join("public", url.pathname)))
    if (!file.startsWith(root)) return res.writeHead(403).end()
    const data = await readFile(file)
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" })
    res.end(data)
  } catch (error) {
    if (error.code === "ENOENT") res.writeHead(404).end("Not found")
    else {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" })
      res.end(error.message || "خطای سرور")
    }
  }
})

server.listen(port, "127.0.0.1", () => {
  console.log(`Longtail Workspace http://127.0.0.1:${port}`)
})
