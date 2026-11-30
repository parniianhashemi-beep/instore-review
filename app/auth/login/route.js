import { createSessionCookie } from "../../../lib/session.js"
import { userPolicy } from "../../../lib/user-access.js"
import { sameSiteWrite } from "../../../lib/access.js"
import { mockLogin } from "../../../lib/mock-users.js"

export const dynamic = "force-dynamic"

export async function POST(request) {
  const crossSite = sameSiteWrite(request)
  if (crossSite) return crossSite

  let body = {}
  try {
    const raw = await request.text()
    if (raw.length > 12000) return Response.json({ ok: false, error: "درخواست ورود بیش از حد بزرگ است." }, { status: 413 })
    body = raw ? JSON.parse(raw) : {}
  } catch {
    return Response.json({ ok: false, error: "اطلاعات ورود خوانده نشد." }, { status: 400 })
  }
  if (body.username) {
    if (process.env.LONGTAIL_MOCK !== "1") {
      return Response.json({ ok: false, error: "ورود با نام کاربری فقط پس از اتصال به شیت کاربران فعال است." }, { status: 503, headers: { "cache-control": "no-store" } })
    }
    const secure = new URL(request.url).protocol === "https:"
    const username = String(body.username || "").trim().toLowerCase()
    if (!mockLogin(username, body.password)) {
      return Response.json({ ok: false, error: "نام کاربری یا رمز عبور درست نیست." }, { status: 401, headers: { "cache-control": "no-store" } })
    }
    return Response.json({ ok: true, email: username }, { headers: { "cache-control": "no-store", "set-cookie": createSessionCookie(username, { secure }) } })
  }

  const clientId = String(process.env.GOOGLE_CLIENT_ID || "").trim()
  if (!clientId || String(process.env.APP_SESSION_SECRET || "").length < 32) {
    return Response.json({ ok: false, error: "ورود روی میزبان تنظیم نشده است." }, { status: 503, headers: { "cache-control": "no-store" } })
  }
  const credential = String(body.credential || "")
  if (!credential || credential.length > 10000) {
    return Response.json({ ok: false, error: "ورود Google انجام نشد." }, { status: 401 })
  }

  try {
    const url = new URL("https://oauth2.googleapis.com/tokeninfo")
    url.searchParams.set("id_token", credential)
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), cache: "no-store" })
    const claims = await response.json().catch(() => ({}))
    const email = String(claims.email || "").trim().toLowerCase()
    const issuer = claims.iss === "accounts.google.com" || claims.iss === "https://accounts.google.com"
    const verified = claims.email_verified === true || claims.email_verified === "true"
    const domain = (process.env.APP_ORGANIZATION_DOMAIN || "").trim().toLowerCase()
    if (!response.ok || claims.aud !== clientId || !issuer || !verified ||
        (domain && String(claims.hd || "").toLowerCase() !== domain) ||
        !Number.isFinite(Number(claims.exp)) || Number(claims.exp) <= Date.now() / 1000 ||
        !userPolicy(email)?.active) {
      return Response.json({ ok: false, error: "این حساب Google اجازهٔ ورود به برنامه را ندارد." }, { status: 403, headers: { "cache-control": "no-store" } })
    }
    return Response.json(
      { ok: true, email },
      { headers: { "cache-control": "no-store", "set-cookie": createSessionCookie(email) } },
    )
  } catch {
    return Response.json({ ok: false, error: "تأیید حساب Google ناموفق بود. دوباره تلاش کنید." }, { status: 502, headers: { "cache-control": "no-store" } })
  }
}
