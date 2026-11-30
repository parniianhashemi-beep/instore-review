import { loadIdentity } from "../../lib/session.js"
import { sameSiteWrite } from "../../lib/access.js"
import { listUsers, updateUser } from "../../lib/user-access.js"

export const dynamic = "force-dynamic"

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
}

async function authorize(request) {
  const identity = await loadIdentity(request)
  if (!identity) return json({ error: "ابتدا وارد شوید." }, 401)
  if (!identity.policy.owner) return json({ error: "فقط ادمین کل می‌تواند کاربران را مدیریت کند." }, 403)
  return null
}

export async function GET(request) {
  const denied = await authorize(request)
  if (denied) return denied
  try { return json(await listUsers()) }
  catch (error) { return json({ error: error.message || "فهرست کاربران در دسترس نیست." }, 503) }
}

export async function PUT(request) {
  const denied = sameSiteWrite(request) || await authorize(request)
  if (denied) return denied
  let body
  try {
    const raw = await request.text()
    if (raw.length > 8000) return json({ error: "درخواست بیش از حد بزرگ است." }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ error: "درخواست معتبر نیست." }, 400)
  }
  try {
    const status = await updateUser(body)
    if (status === 200) return json({ ok: true })
    const errors = { 400: "نام کاربری، رمز یا دسترسی‌ها را بررسی کنید.", 409: "ادمین کل را نمی‌توان غیرفعال کرد." }
    return json({ error: errors[status] || "ذخیره انجام نشد." }, status)
  } catch (error) {
    return json({ error: error.message || "ذخیرهٔ دسترسی انجام نشد." }, error.status || 503)
  }
}
