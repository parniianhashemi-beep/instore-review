import { reviewer } from "../../lib/access.js"
import { contractPreview } from "../../lib/contract-review.js"

export const dynamic = "force-dynamic"

const headers = { "Cache-Control": "private, no-store" }

export async function GET(request) {
  const identity = await reviewer(request, { permission: "contractRead" })
  if (identity instanceof Response) return identity

  try {
    return Response.json(await contractPreview(new URL(request.url).searchParams), { headers })
  } catch (error) {
    const message = error instanceof Error && /[\u0600-\u06ff]/.test(error.message)
      ? error.message
      : "پیش‌نمایش از شیت خوانده نشد. اتصال را بررسی کنید و دوباره تلاش کنید."
    return Response.json({ error: message }, { status: 503, headers })
  }
}
