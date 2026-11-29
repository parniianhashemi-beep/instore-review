import { hubPageResponse, merchantWorkspaceResponse } from "../../lib/html-response.js"

export const dynamic = "force-dynamic"

export async function GET(_request, { params }) {
  const workspace = Array.isArray(params.workspace) ? params.workspace.join("/") : ""

  if (workspace === "merchant-matching/workspace") return merchantWorkspaceResponse()
  if (workspace === "merchant-matching" || workspace === "contract-review") return hubPageResponse()

  return new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  })
}
