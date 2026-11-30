import { readSession } from "../../lib/session.js"
import { sameSiteWrite } from "../../lib/access.js"
import { listUsers, updateUser } from "../../lib/user-access.js"

export const dynamic = "force-dynamic"

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
}

function authorize(request) {
  const identity = readSession(request)
  if (!identity) return json({ error: "ابتدا با حساب Google وارد شوید." }, 401)
  if (!identity.policy.owner) return json({ error: "دسترسی مدیریت کاربران لازم است." }, 403)
  return null
}

export function GET(request) {
  const denied = authorize(request)
  if (denied) return denied
  try { return json(listUsers()) }
  catch { return json({ error: "فهرست کاربران در دسترس نیست." }, 503) }
}

export async function PUT(request) {
  const denied = sameSiteWrite(request) || authorize(request)
  if (denied) return denied
  let body
  try {
    const raw = await request.text()
    if (raw.length > 4096) return json({ error: "درخواست بیش از حد بزرگ است." }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ error: "درخواست معتبر نیست." }, 400)
  }
  try {
    const status = updateUser(body)
    if (status === 200) return json({ ok: true })
    const errors = {
      400: "ایمیل کاری یا ترکیب دسترسی‌ها را بررسی کنید.",
      409: "دسترسی مالک از این صفحه قابل تغییر نیست.",
      503: "محل ذخیرهٔ دسترسی‌ها روی میزبان تنظیم نشده است.",
    }
    return json({ error: errors[status] }, status)
  } catch {
    return json({ error: "ذخیرهٔ دسترسی انجام نشد." }, 503)
  }
}
