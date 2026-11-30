import { readFileSync } from "node:fs"

export const dynamic = "force-dynamic"

export function GET() {
  const { version } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"))
  const configuredVersion = (process.env.WINDOWS_RELEASE_VERSION || "").trim()
  const fileId = (process.env.WINDOWS_RELEASE_DRIVE_FILE_ID || "").trim()
  const downloadUrl = configuredVersion === version && /^[A-Za-z0-9_-]{10,200}$/.test(fileId)
    ? `https://drive.google.com/file/d/${fileId}/view`
    : null
  return Response.json({ version, downloadUrl }, { headers: { "Cache-Control": "no-store" } })
}
