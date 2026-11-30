import { parseA1 } from "./a1.js"

export const SOURCE_SHEET_ID = "19dQcEMVJUEtD9PJD7l84l4JsZH2hxNoK9ejCWN3nH1M"
export const REPORT_SHEET_ID = "1YF81MqW8l3GKwwQCj74c8HfaBDEaN6hpOgGXgmtqA6I"

const READ_ONLY_TABS = new Set(["online", "social", "New Flow", "_Venture_Cache_Auto", "_Final_Names", "Dup Check", "Pending"])
const OUTPUT_TABS = new Set(["general", "آماده فعال‌سازی", "نیاز به تغییر نام", "نیازمند بررسی دستی", "تغییر نام انجام شد"])
const APP_TABS = new Set(["LW_Users", "LW_Sessions", "LW_Naming_History", "LW_Release"])

function pathEndsRead(url) {
  return String(url || "").includes("/values:batchGet")
}

function rangesOf(url, body) {
  const parsed = new URL(url)
  const fromQuery = parsed.searchParams.getAll("ranges")
  if (fromQuery.length) return fromQuery
  const marker = "/values/"
  const index = parsed.pathname.indexOf(marker)
  if (index >= 0) {
    const rest = parsed.pathname.slice(index + marker.length).split(":")[0]
    return [decodeURIComponent(rest)]
  }
  const data = body && Array.isArray(body.data) ? body.data.map((item) => item.range).filter(Boolean) : []
  return data
}

function columnsTouched(range) {
  const parsed = parseA1(range)
  const start = parsed.start.column == null ? 0 : parsed.start.column
  const end = parsed.end.column == null ? start : parsed.end.column
  const columns = []
  for (let column = Math.min(start, end); column <= Math.max(start, end); column += 1) columns.push(column)
  return { sheet: parsed.sheet, columns }
}

export function guardSheetsRequest({ method, spreadsheetId, url, body, contractIds = [] }) {
  const verb = String(method || "GET").toUpperCase()
  const known = new Set([SOURCE_SHEET_ID, REPORT_SHEET_ID, ...contractIds.filter(Boolean)])
  if (!known.has(spreadsheetId)) return { ok: false, error: "این شیت در برنامه ثبت نشده است." }
  if (verb === "GET" || pathEndsRead(url)) return { ok: true }
  if (contractIds.includes(spreadsheetId)) return { ok: false, error: "شیت قرارداد فقط خواندنی است." }
  const writing = verb === "POST" || verb === "PUT" || verb === "PATCH" || verb === "DELETE"
  if (!writing) return { ok: false, error: "درخواست شیت پذیرفته نشد." }
  const path = new URL(url).pathname
  if (spreadsheetId === SOURCE_SHEET_ID && path.endsWith(":clear")) return { ok: false, error: "پاک کردن شیت مبدأ مجاز نیست." }
  const ranges = rangesOf(url, body)
  for (const range of ranges) {
    let touched
    try { touched = columnsTouched(range) }
    catch { return { ok: false, error: "محدودهٔ شیت نامعتبر است." } }
    const title = touched.sheet
    if (!title) return { ok: false, error: "نام تب در محدوده لازم است." }
    if (title.startsWith("آرشیو ") || APP_TABS.has(title)) continue
    if (READ_ONLY_TABS.has(title) && title !== "New Flow") return { ok: false, error: "تب «" + title + "» فقط خواندنی است." }
    if (title === "New Flow") {
      const allowed = new Set([8, 11])
      if (touched.columns.some((column) => !allowed.has(column))) return { ok: false, error: "در New Flow فقط ستون‌های I و L نوشته می‌شوند." }
      continue
    }
    if (spreadsheetId === REPORT_SHEET_ID && (OUTPUT_TABS.has(title) || title.startsWith("آرشیو "))) continue
    if (spreadsheetId === REPORT_SHEET_ID && OUTPUT_TABS.has(title) === false && !title.startsWith("آرشیو ")) {
      return { ok: false, error: "نوشتن در این تب گزارش مجاز نیست." }
    }
  }
  if (spreadsheetId === SOURCE_SHEET_ID && path.endsWith(":batchUpdate") && body && Array.isArray(body.requests)) {
    for (const request of body.requests) {
      if (request.updateCells) {
        const grid = request.updateCells.range || {}
        const column = grid.startColumnIndex
        if ((column !== 8 && column !== 11) || grid.endColumnIndex !== column + 1) return { ok: false, error: "در New Flow فقط ستون‌های I و L نوشته می‌شوند." }
      } else if (request.repeatCell) {
        const grid = request.repeatCell.range || {}
        if (grid.startColumnIndex !== 13 || grid.endColumnIndex !== 14) return { ok: false, error: "در New Flow فقط رنگ ستون N تغییر می‌کند." }
      } else return { ok: false, error: "تغییر ساختار New Flow مجاز نیست." }
    }
  }
  return { ok: true }
}
