import { columnLetters, parseA1 } from "./a1.js"
import { OUTPUT_SCHEMAS } from "./classify.js"
import { guardSheetsRequest, REPORT_SHEET_ID, SOURCE_SHEET_ID } from "./sheet-guard.js"

const books = new Map()
let sheetSerial = 1

function budget() {
  const value = Number(process.env.LONGTAIL_ROW_BUDGET || 20000)
  return Number.isFinite(value) && value >= 5 ? value : 20000
}

function cell(value = "") {
  return { value: value == null ? "" : String(value), formula: "", background: null }
}

function makeSheet(title, rows) {
  return { id: sheetSerial++, title, rows: rows.map((row) => row.map((value) => cell(value))) }
}

function book(id) {
  const found = books.get(id)
  if (!found) throw Object.assign(new Error("شیت پیدا نشد."), { status: 404 })
  return found
}

function ensureWidth(sheet, width) {
  for (const row of sheet.rows) while (row.length < width) row.push(cell())
}

function ensureRow(sheet, index) {
  while (sheet.rows.length <= index) sheet.rows.push([])
}

function display(entry, formula) {
  if (!entry) return ""
  if (formula && entry.formula) return entry.formula
  return entry.value
}

function bounds(sheet, parsed) {
  const lastRow = Math.max(sheet.rows.length - 1, 0)
  const lastColumn = sheet.rows.reduce((max, row) => Math.max(max, row.length - 1), 0)
  const startRow = parsed.start.row == null ? 0 : parsed.start.row
  const endRow = parsed.end.row == null ? lastRow : parsed.end.row
  const startColumn = parsed.start.column == null ? 0 : parsed.start.column
  const endColumn = parsed.end.column == null ? lastColumn : parsed.end.column
  return {
    startRow: Math.max(0, Math.min(startRow, endRow)),
    endRow: Math.max(startRow, endRow),
    startColumn: Math.max(0, Math.min(startColumn, endColumn)),
    endColumn: Math.max(startColumn, endColumn),
  }
}

function readRange(sheet, range, formula) {
  const parsed = parseA1(sheet.title + "!" + range.split("!").pop())
  const box = bounds(sheet, parsed)
  const values = []
  for (let rowIndex = box.startRow; rowIndex <= box.endRow; rowIndex += 1) {
    const row = []
    for (let column = box.startColumn; column <= box.endColumn; column += 1) row.push(display(sheet.rows[rowIndex]?.[column], formula))
    while (row.length && row[row.length - 1] === "") row.pop()
    values.push(row)
  }
  while (values.length && values[values.length - 1].length === 0) values.pop()
  return values
}

function writeRange(sheet, range, values) {
  const parsed = parseA1(range.includes("!") ? range : sheet.title + "!" + range)
  const box = bounds(sheet, { ...parsed, end: parsed.end.row == null ? parsed.start : parsed.end })
  values.forEach((row, rowOffset) => {
    const rowIndex = (parsed.start.row == null ? 0 : parsed.start.row) + rowOffset
    ensureRow(sheet, rowIndex)
    row.forEach((value, columnOffset) => {
      const column = (parsed.start.column == null ? 0 : parsed.start.column) + columnOffset
      ensureWidth(sheet, column + 1)
      const text = value == null ? "" : String(value)
      if (text.startsWith("=")) throw Object.assign(new Error("نوشتن فرمول مجاز نیست."), { status: 400 })
      const current = sheet.rows[rowIndex][column]
      if (current?.formula) throw Object.assign(new Error("سلول فرمول‌دار بازنویسی نشد."), { status: 400 })
      sheet.rows[rowIndex][column] = { ...cell(text), background: current?.background || null }
    })
  })
  archiveIfNeeded(sheet)
}

function archiveIfNeeded(sheet) {
  const limit = budget()
  if (!sheet.rows.length || sheet.rows.length <= limit || sheet.title.startsWith("آرشیو ")) return
  const keep = Math.min(2000, limit - 1)
  const moved = sheet.rows.splice(1, sheet.rows.length - keep)
  const archive = bookOf(sheet).sheets.find((item) => item.title === "آرشیو " + sheet.title) || makeSheet("آرشیو " + sheet.title, [])
  if (!bookOf(sheet).sheets.includes(archive)) bookOf(sheet).sheets.push(archive)
  if (!archive.rows.length && sheet.rows[0]) archive.rows.push(sheet.rows[0].map((entry) => cell(entry.value)))
  archive.rows.push(...moved)
}

const owners = new Map()
function bookOf(sheet) {
  for (const item of books.values()) if (item.sheets.includes(sheet)) return item
  throw new Error("شیت داخلی پیدا نشد.")
}

function findSheet(workbook, title) {
  const found = workbook.sheets.find((item) => item.title === title)
  if (!found) throw Object.assign(new Error("تب «" + title + "» پیدا نشد."), { status: 404 })
  return found
}

function sheetFromRange(workbook, range) {
  const parsed = parseA1(range)
  return findSheet(workbook, parsed.sheet || workbook.sheets[0].title)
}

export function resetMockSheets() {
  books.clear()
  sheetSerial = 1
  seed()
}

function seed() {
  const flow = [
    ["Request ID", "Brand Name (fa)", "Brand Name (en)", "Category", "Sub Category", "", "Branch Name", "", "", "", "", "", "", "Online Site Alert", "Duplicate Callback URL", "Final Step", "Owner National Code", "Owner Mobile", "Owner First Name", "Owner Last Name", "", "", "", "", "", ""],
  ]
  const add = (values) => {
    const row = Array(26).fill("")
    Object.entries(values).forEach(([index, value]) => { row[Number(index)] = value })
    flow.push(row)
  }
  add({ 0: "SMR-SOCIAL", 1: "پوشاک روناک", 2: "ronak", 3: "مد و پوشاک", 4: "پوشاک زنانه", 6: "شعبه ونک - تهران", 13: "ONLINE SITE EXISTS - DUPLICATE NAME KEPT", 14: "https://instagram.com/ronak.shop", 16: "0012345678", 17: "09120000000", 18: "مریم", 19: "روناک" })
  add({ 0: "SMR-WEB", 1: "ساعت زمرد", 2: "zomord", 3: "ساعت و عینک", 4: "ساعت", 6: "شعبه کوه نور - تهران", 13: "ONLINE SITE EXISTS - DUPLICATE NAME KEPT", 14: "https://shop.example.invalid", 16: "0087654321", 17: "09121111111", 18: "علی", 19: "زمردی" })
  add({ 0: "SMR-NAME", 1: "زمرد", 2: "zomord", 3: "ساعت و عینک", 4: "ساعت", 6: "شعبه سعادت‌آباد - تهران" })
  add({ 0: "SMR-LIVE", 1: "کتاب آبان", 2: "aban", 3: "کتاب و لوازم التحریر و اسباب بازی", 4: "کتاب", 8: "کتاب آبان", 11: "aban-book", 15: "Ready to Live", 21: "کتابآبان", 22: "abanbook" })
  add({ 0: "SMR-REN", 1: "کیف ناز", 2: "naz", 3: "کیف و کفش", 4: "کیف، ساک و کوله", 13: "ONLINE SITE EXISTS - DUPLICATE NAME KEPT", 14: "https://instagram.com/naz.bag", 16: "0011111111", 17: "09122222222", 18: "سارا", 19: "نازی" })
  const readyName = Object.keys(OUTPUT_SCHEMAS).find((name) => name.startsWith("آماده"))
  const renameName = Object.keys(OUTPUT_SCHEMAS).find((name) => name.includes("تغییر نام"))
  const manualName = Object.keys(OUTPUT_SCHEMAS).find((name) => name.includes("دستی"))
  const doneName = Object.keys(OUTPUT_SCHEMAS).find((name) => name.includes("انجام"))
  const header = OUTPUT_SCHEMAS.general
  const socialResult = header.map((name) => {
    if (name === "شناسه درخواست") return "SMR-SOCIAL"
    if (name === "برند" || name === "نام فارسی اصلی") return "پوشاک روناک"
    if (name === "نام انگلیسی اصلی") return "ronak"
    if (name === "سایت") return "https://instagram.com/ronak.shop"
    if (name.includes("پیشنهاد سامانه") || name === "تصمیم نهایی") return readyName
    if (name === "دلیل پیشنهاد") return "آماده فعال‌سازی است چون لینک یکتا، کد ملی و نام فارسی با تب social جور هستند."
    if (name === "وضعیت بررسی") return "تأیید اپراتور"
    return ""
  })
  const renameHeader = OUTPUT_SCHEMAS[renameName]
  const renameResult = renameHeader.map((name) => {
    if (name === "شناسه درخواست") return "SMR-REN"
    if (name === "پیشنهاد نام فارسی") return "کیف ناز"
    if (name === "پیشنهاد نام انگلیسی") return "naz-bag"
    if (name.includes("پیشنهاد سامانه") || name === "تصمیم نهایی") return "فعال\u200cسازی با اسم جدید"
    return ""
  })
  books.set(SOURCE_SHEET_ID, { sheets: [makeSheet("New Flow", flow), makeSheet("_Venture_Cache_Auto", [["en", "fa", "", "", "", "id"]]), makeSheet("_Final_Names", [["id", "en", "fa"]])] })
  books.set(REPORT_SHEET_ID, {
    sheets: [
      makeSheet("general", [header, socialResult]),
      makeSheet(readyName, [OUTPUT_SCHEMAS[readyName]]),
      makeSheet(renameName, [renameHeader, renameResult]),
      makeSheet(manualName, [OUTPUT_SCHEMAS[manualName]]),
      makeSheet(doneName, [OUTPUT_SCHEMAS[doneName]]),
      makeSheet("online", [["name", "local_name", "site_link", "national_id", "mobile"], ["zomord", "زمرد", "https://shop.example.invalid", "0087654321", "09121111111"]]),
      makeSheet("social", [["name", "local_name", "site_link", "national_id", "mobile"], ["ronak", "پوشاک روناک", "https://instagram.com/ronak.shop", "0012345678", "09120000000"]]),
    ],
  })
  const dup = Array.from({ length: 27 }, () => "")
  const dupRow = [...dup]
  dupRow[0] = "C-100"
  dupRow[1] = "2026-02-01"
  dupRow[2] = "فروشگاه آزمایش"
  dupRow[3] = "demo"
  dupRow[4] = "پوشاک"
  dupRow[7] = "تهران"
  dupRow[9] = "PENDING"
  dupRow[16] = "کنسل شود"
  dupRow[24] = "123456"
  dupRow[25] = "INDIVIDUAL"
  dupRow[26] = "2026-02-02"
  const self = [...dup]
  self[0] = "C-200"
  self[1] = "2026-02-03"
  self[2] = "خودثبت‌نام"
  self[3] = "self"
  self[4] = "کتاب"
  self[7] = "اصفهان"
  self[9] = "PENDING"
  self[25] = "INDIVIDUAL"
  const pendingWidth = 40
  const pendingRow = Array(pendingWidth).fill("")
  pendingRow[12] = "P-300"
  pendingRow[13] = "2026-03-01"
  pendingRow[14] = "آنلاین آزمایش"
  pendingRow[15] = "online-demo"
  pendingRow[16] = "ساعت"
  pendingRow[19] = "شیراز"
  pendingRow[21] = "PENDING"
  pendingRow[23] = "IN_STORE,ONLINE"
  pendingRow[33] = "INDIVIDUAL"
  books.set(process.env.CONTRACT_DUP_CHECK_SHEET_ID || "mock-dup", { sheets: [makeSheet("Dup Check", [Array(27).fill("سرستون"), dupRow, self])] })
  books.set(process.env.CONTRACT_PENDING_SHEET_ID || "mock-pending", { sheets: [makeSheet("Pending", [Array(pendingWidth).fill("سرستون"), Array(pendingWidth).fill(""), pendingRow])] })
  owners.clear()
}

export function mockSheetsFetch(url, options = {}) {
  const method = String(options.method || "GET").toUpperCase()
  const body = options.body ? JSON.parse(options.body) : null
  const parsed = new URL(url)
  const match = /\/spreadsheets\/([^/:]+)/.exec(parsed.pathname)
  if (!match) return json(404, { error: { message: "شیت پیدا نشد." } })
  const spreadsheetId = decodeURIComponent(match[1])
  const contractIds = [process.env.CONTRACT_DUP_CHECK_SHEET_ID || "mock-dup", process.env.CONTRACT_PENDING_SHEET_ID || "mock-pending"]
  const guard = guardSheetsRequest({ method, spreadsheetId, url, body, contractIds })
  if (!guard.ok) return json(400, { error: { message: guard.error } })
  const workbook = book(spreadsheetId)
  if (parsed.pathname.endsWith("/values:batchGet")) return json(200, batchGet(workbook, body, parsed))
  if (parsed.pathname.endsWith("/values:batchUpdate")) return json(200, batchValues(workbook, body))
  if (parsed.pathname.endsWith(":batchUpdate")) return json(200, batchStructure(workbook, body))
  if (parsed.pathname.includes("/values/")) return valuesRequest(workbook, parsed, method, body)
  if (method === "GET") return json(200, metadata(workbook, parsed))
  return json(400, { error: { message: "درخواست شیت پشتیبانی نشد." } })
}

function metadata(workbook, url) {
  const sheets = workbook.sheets.map((sheet) => ({
    properties: {
      sheetId: sheet.id,
      title: sheet.title,
      gridProperties: {
        rowCount: Math.max(sheet.rows.length, 1),
        columnCount: Math.max(sheet.rows.reduce((max, row) => Math.max(max, row.length), 1), 1),
      },
    },
  }))
  const wantsGrid = url.searchParams.has("includeGridData") || String(url.searchParams.get("fields") || "").includes("rowData") || url.searchParams.has("ranges")
  if (wantsGrid) {
    const range = url.searchParams.get("ranges") || "A1"
    const parsed = parseA1(range)
    const sheet = findSheet(workbook, parsed.sheet)
    const box = bounds(sheet, parsed)
    const rowData = []
    for (let rowIndex = box.startRow; rowIndex <= box.endRow; rowIndex += 1) {
      const values = []
      for (let column = box.startColumn; column <= box.endColumn; column += 1) {
        const entry = sheet.rows[rowIndex]?.[column]
        const background = entry?.background
        values.push(background ? { effectiveFormat: { backgroundColor: background }, userEnteredFormat: { backgroundColor: background, backgroundColorStyle: { rgbColor: background } } } : {})
      }
      rowData.push({ values })
    }
    const entry = sheets.find((item) => item.properties.title === sheet.title)
    if (entry) entry.data = [{ startRow: box.startRow, startColumn: box.startColumn, rowData }]
  }
  return { sheets }
}

function valuesRequest(workbook, url, method, body) {
  const marker = "/values/"
  const raw = decodeURIComponent(url.pathname.slice(url.pathname.indexOf(marker) + marker.length))
  const clear = raw.endsWith(":clear")
  const append = raw.endsWith(":append")
  const range = raw.replace(/:(?:clear|append)$/, "")
  const sheet = sheetFromRange(workbook, range)
  if (method === "GET") {
    const formula = url.searchParams.get("valueRenderOption") === "FORMULA"
    return json(200, { range, values: readRange(sheet, range, formula) })
  }
  if (clear) {
    const parsed = parseA1(range)
    const box = bounds(sheet, parsed)
    for (let rowIndex = box.startRow; rowIndex <= box.endRow; rowIndex += 1) {
      for (let column = box.startColumn; column <= box.endColumn; column += 1) {
        if (sheet.rows[rowIndex]?.[column]) sheet.rows[rowIndex][column] = cell()
      }
    }
    return json(200, { clearedRange: range })
  }
  if (append) {
    const values = body?.values || []
    values.forEach((row) => sheet.rows.push(row.map((value) => cell(value))))
    archiveIfNeeded(sheet)
    return json(200, { updates: { updatedRows: values.length } })
  }
  writeRange(sheet, range, body?.values || [])
  return json(200, { updatedCells: (body?.values || []).reduce((sum, row) => sum + row.length, 0) })
}

function batchGet(workbook, body, url) {
  const formula = (body?.valueRenderOption || url.searchParams.get("valueRenderOption")) === "FORMULA"
  const ranges = body?.ranges || url.searchParams.getAll("ranges")
  return { valueRanges: ranges.map((range) => ({ range, values: readRange(sheetFromRange(workbook, range), range, formula) })) }
}

function batchValues(workbook, body) {
  let updated = 0
  for (const item of body?.data || []) {
    writeRange(sheetFromRange(workbook, item.range), item.range, item.values || [])
    updated += (item.values || []).reduce((sum, row) => sum + row.length, 0)
  }
  return { totalUpdatedCells: updated }
}

function sheetById(workbook, id) {
  const found = workbook.sheets.find((item) => item.id === id)
  if (!found) throw Object.assign(new Error("تب پیدا نشد."), { status: 404 })
  return found
}

function userValue(cellValue) {
  const entered = cellValue?.userEnteredValue || {}
  return entered.stringValue ?? entered.numberValue ?? ""
}

function batchStructure(workbook, body) {
  for (const request of body?.requests || []) {
    if (request.appendDimension) {
      const sheet = sheetById(workbook, request.appendDimension.sheetId)
      ensureWidth(sheet, (sheet.rows[0]?.length || 0) + Number(request.appendDimension.length || 0))
    } else if (request.updateCells) {
      const sheet = sheetById(workbook, request.updateCells.start.sheetId)
      const rowIndex = request.updateCells.start.rowIndex
      const column = request.updateCells.start.columnIndex || 0
      request.updateCells.rows.forEach((row, offset) => {
        const values = (row.values || []).map(userValue)
        writeRange(sheet, columnLetters(column) + (rowIndex + offset + 1), [values])
      })
    } else if (request.appendCells) {
      const sheet = sheetById(workbook, request.appendCells.sheetId)
      for (const row of request.appendCells.rows || []) sheet.rows.push((row.values || []).map((entry) => cell(userValue(entry))))
      archiveIfNeeded(sheet)
    } else if (request.deleteDimension) {
      const range = request.deleteDimension.range
      const sheet = sheetById(workbook, range.sheetId)
      sheet.rows.splice(range.startIndex, range.endIndex - range.startIndex)
    } else if (request.repeatCell) {
      const range = request.repeatCell.range
      const sheet = sheetById(workbook, range.sheetId)
      const format = request.repeatCell.cell?.userEnteredFormat || {}
      const color = format.backgroundColor || format.backgroundColorStyle?.rgbColor || null
      for (let rowIndex = range.startRowIndex; rowIndex < range.endRowIndex; rowIndex += 1) {
        ensureRow(sheet, rowIndex)
        ensureWidth(sheet, range.endColumnIndex)
        const current = sheet.rows[rowIndex][range.startColumnIndex] || cell()
        sheet.rows[rowIndex][range.startColumnIndex] = { ...current, background: color }
      }
    }
  }
  return { replies: (body?.requests || []).map(() => ({})) }
}

function json(status, payload) {
  return {
    ok: status < 400,
    status,
    async text() { return JSON.stringify(payload) },
    async json() { return payload },
  }
}

export function debugValues(spreadsheetId, title) {
  const sheet = books.get(spreadsheetId)?.sheets.find((item) => item.title === title)
  if (!sheet) return []
  return sheet.rows.map((row) => row.map((entry) => entry?.value || ""))
}

export function debugBackground(spreadsheetId, title, rowIndex, column) {
  return books.get(spreadsheetId)?.sheets.find((item) => item.title === title)?.rows[rowIndex]?.[column]?.background || null
}

export function setMockFormula(spreadsheetId, title, rowIndex, column, formula) {
  const sheet = books.get(spreadsheetId).sheets.find((item) => item.title === title)
  sheet.rows[rowIndex][column].formula = formula
}

resetMockSheets()
