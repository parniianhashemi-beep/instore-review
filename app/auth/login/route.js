import { createSessionCookie } from "../../../lib/session.js"
import { sameSiteWrite } from "../../../lib/access.js"
import { mockLogin } from "../../../lib/mock-users.js"
import { authenticateUser } from "../../../lib/users-sheet.js"

export const dynamic = "force-dynamic"

const headers = { "cache-control": "no-store" }

export async function POST(request) {
  const crossSite = sameSiteWrite(request)
  if (crossSite) return crossSite
  let body = {}
  try {
    const raw = await request.text()
    if (raw.length > 4000) return Response.json({ ok: false, error: "درخواست ورود بیش از حد بزرگ است." }, { status: 413, headers })
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return Response.json({ ok: false, error: "اطلاعات ورود خوانده نشد." }, { status: 400, headers })
  }
  const username = String(body.username || "").trim().toLowerCase()
  if (!username) return Response.json({ ok: false, error: "نام کاربری و رمز عبور را وارد کنید." }, { status: 400, headers })
  try {
    const user = process.env.LONGTAIL_MOCK === "1"
      ? mockLogin(username, body.password)
      : await authenticateUser(username, body.password)
    if (!user) return Response.json({ ok: false, error: "نام کاربری یا رمز عبور درست نیست." }, { status: 401, headers })
    const secure = new URL(request.url).protocol === "https:"
    return Response.json({ ok: true, email: username }, {
      headers: { ...headers, "set-cookie": createSessionCookie(username, { secure, sessionVersion: user.sessionVersion }) },
    })
  } catch (error) {
    return Response.json({ ok: false, error: error.message || "ورود انجام نشد." }, { status: error.status || 503, headers })
  }
}
