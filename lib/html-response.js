import { readFile } from "node:fs/promises"
import path from "node:path"

async function htmlResponse(filename, transform = (value) => value) {
  const source = await readFile(path.join(process.cwd(), filename), "utf8")
  return new Response(transform(source), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  })
}

export async function hubPageResponse() {
  const pkg = JSON.parse(await readFile(path.join(process.cwd(), "package.json"), "utf8"))
  const version = /^[0-9]+\.[0-9]+\.[0-9]+(?:[-+][0-9A-Za-z.-]+)?$/.test(pkg.version) ? pkg.version : "—"
  return htmlResponse("hub.html", source => source.replace("__APP_VERSION__", version))
}

export function merchantWorkspaceResponse() {
  const clientId = JSON.stringify(String(process.env.GOOGLE_CLIENT_ID || ""))
  return htmlResponse("index.html", source =>
    source.replace('const GOOGLE_CLIENT_ID = "";', `const GOOGLE_CLIENT_ID = ${clientId};`),
  )
}
