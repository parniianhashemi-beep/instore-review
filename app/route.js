import { hubPageResponse } from "../lib/html-response.js"

export const dynamic = "force-dynamic"

export async function GET() {
  return hubPageResponse()
}
