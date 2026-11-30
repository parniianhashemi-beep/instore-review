import { isNewer, localVersion, publishedRelease } from "../../lib/drive-release.js"

export const dynamic = "force-dynamic"

export async function GET() {
  const version = localVersion()
  const published = await publishedRelease()
  const updateRequired = Boolean(published && isNewer(published.version, version))
  return Response.json({
    version,
    published: published?.version || null,
    updateRequired,
    fileName: updateRequired ? published.fileName : null,
  }, { headers: { "Cache-Control": "no-store" } })
}
