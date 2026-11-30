import { hubPageResponse, merchantWorkspaceResponse } from "../../lib/html-response.js"
import { readSession } from "../../lib/session.js"

export const dynamic = "force-dynamic"

export async function GET(request, { params }) {
  const workspace = Array.isArray(params.workspace) ? params.workspace.join("/") : ""
  const permissions = readSession(request)?.policy.permissions
  const merchant = workspace === "merchant-matching" || workspace === "merchant-matching/workspace"
  if (permissions && ((merchant && !permissions.merchantRead) ||
      (workspace === "contract-review" && !permissions.contractRead))) {
    return new Response("به این بخش دسترسی نداری.", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
    })
  }

  if (workspace === "merchant-matching/workspace") return merchantWorkspaceResponse()
  if (workspace === "merchant-matching" || workspace === "contract-review") return hubPageResponse()

  return new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  })
}
