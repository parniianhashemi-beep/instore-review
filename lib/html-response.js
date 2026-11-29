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

export function hubPageResponse() {
  return htmlResponse("hub.html")
}

export function merchantWorkspaceResponse() {
  const clientId = JSON.stringify(String(process.env.GOOGLE_CLIENT_ID || ""))
  return htmlResponse("index.html", source =>
    source.replace('const GOOGLE_CLIENT_ID = "";', `const GOOGLE_CLIENT_ID = ${clientId};`),
  )
}
