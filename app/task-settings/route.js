import { loadIdentity } from "../../lib/session.js"

export const dynamic = "force-dynamic"

const headers = { "Cache-Control": "private, no-store" }

export async function GET(request) {
  const session = await loadIdentity(request)
  if (!session) return Response.json({ error: "ورود لازم است." }, { status: 401, headers })

  if (!session.policy.permissions.settings) {
    return Response.json({ error: "دسترسی مدیریتی لازم است." }, { status: 403, headers })
  }

  const module = new URL(request.url).searchParams.get("module")
  if ((module === "merchant-matching" && !session.policy.permissions.merchantRead) ||
      (module === "naming" && !session.policy.permissions.namingRead) ||
      (module === "contract-review" && !session.policy.permissions.contractRead)) {
    return Response.json({ error: "دسترسی این ماژول لازم است." }, { status: 403, headers })
  }
  if (module === "merchant-matching") {
    return Response.json({ settings: [
      ["مبدأ بررسی", "New Flow، online و social"],
      ["دسترسی شیت", "خواندن مبدأ و ثبت نتیجه در تب‌های گزارش"],
    ] }, { headers })
  }
  if (module === "contract-review") {
    const configured = Boolean(process.env.CONTRACT_DUP_CHECK_SHEET_ID && process.env.CONTRACT_PENDING_SHEET_ID)
    return Response.json({ settings: [
      ["دسترسی شیت", "فقط‌خواندنی"],
      ["شناسه‌های شیت مبدأ", configured ? "تنظیم شده‌اند" : "هنوز کامل تنظیم نشده‌اند"],
    ] }, { headers })
  }
  return Response.json({ error: "ماژول پیدا نشد." }, { status: 404, headers })
}
