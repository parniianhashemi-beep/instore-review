import { googleSheetsAccessToken } from "./google-sheets-auth.js"
import { createHash } from "node:crypto"

const GROUPS = ["promotery", "self-signup", "online"]
const CHANNELS = ["IN_STORE,ONLINE", "IN_STORE,ONLINE,SOCIAL"]
const PAGE_SIZE = 30
const CACHE_MS = 5 * 60_000

let snapshot
let loading

function selectionKey(row) {
  const values = [row.sourceRow, row.caseId, row.createdAt, row.updatedAt, row.brand, row.englishName, row.category, row.city, row.status, row.action || "", row.channel || "", row.referral, row.ownership, row.stage, row.duplicateCheck, row.duplicateRating, row.cleaning]
  return createHash("sha256").update(JSON.stringify(values)).digest("base64url")
}

function cell(rows, row, column = 0) {
  return String(rows[row]?.[column] ?? "").trim()
}

async function readRanges(token, id, tab, ranges) {
  if (!id) throw new Error("شناسهٔ شیت مبدأ Contract Review تنظیم نشده است.")
  const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values:batchGet`)
  url.searchParams.set("valueRenderOption", "FORMATTED_VALUE")
  url.searchParams.set("fields", "valueRanges(values)")
  for (const range of ranges) url.searchParams.append("ranges", `'${tab}'!${range}`)
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(45_000),
  })
  if (response.status === 403 || response.status === 404) {
    throw new Error(`دسترسی خواندن تب «${tab}» را در شیت مبدأ بررسی کنید.`)
  }
  if (!response.ok) throw new Error(`خواندن تب «${tab}» انجام نشد. دوباره تلاش کنید.`)
  const { valueRanges } = await response.json()
  if (valueRanges?.length !== ranges.length) throw new Error(`پاسخ تب «${tab}» کامل نبود.`)
  return valueRanges.map(range => range.values || [])
}

async function loadContracts() {
  const token = await googleSheetsAccessToken({ readOnly: true })
  const [[dup, dupCity, dupStatus, dupAction, dupOwnership, dupDetails], [review, pending, pendingCity, pendingStatus, pendingChannel, pendingOwnership, pendingDetails]] = await Promise.all([
    readRanges(token, process.env.CONTRACT_DUP_CHECK_SHEET_ID, "Dup Check",
      ["A2:E", "H2:H", "J2:J", "Q2:Q", "Y2:AA", "K2:P"]),
    readRanges(token, process.env.CONTRACT_PENDING_SHEET_ID, "Pending",
      ["B3:E", "M3:Q", "T3:T", "V3:V", "X3:X", "AH3:AJ", "W3:AB"]),
  ])

  const groups = { promotery: [], "self-signup": [], online: [] }
  for (let i = 0; i < dup.length; i++) {
    const caseId = cell(dup, i)
    const status = cell(dupStatus, i)
    if (!caseId || status !== "PENDING" || cell(dupOwnership, i, 1) !== "INDIVIDUAL") continue
    const promotery = /^[0-9]{6}$/.test(cell(dupOwnership, i))
    const action = cell(dupAction, i)
    groups[promotery ? "promotery" : "self-signup"].push({
      caseId, sourceRow: i + 2, status, action,
      brand: cell(dup, i, 2), englishName: cell(dup, i, 3),
      category: cell(dup, i, 4), city: cell(dupCity, i),
      createdAt: cell(dup, i, 1), referral: cell(dupOwnership, i), ownership: cell(dupOwnership, i, 1),
      updatedAt: cell(dupOwnership, i, 2),
      stage: cell(dupDetails, i), duplicateCheck: cell(dupDetails, i, 2),
      duplicateRating: cell(dupDetails, i, 3), cleaning: cell(dupDetails, i, 4),
    })
  }

  const onlineCounts = Object.fromEntries(CHANNELS.map(channel => [channel, 0]))
  const unexpectedChannels = {}
  for (let i = 0; i < pending.length; i++) {
    const caseId = cell(pending, i)
    const channel = cell(pendingChannel, i)
    if (!caseId) continue
    const checkbox = cell(review, i, 1).toUpperCase()
    if (cell(review, i) || (checkbox && checkbox !== "FALSE") || cell(review, i, 2) || cell(review, i, 3)) continue
    if (!CHANNELS.includes(channel)) {
      const name = channel || "خالی"
      unexpectedChannels[name] = (unexpectedChannels[name] || 0) + 1
      continue
    }
    groups.online.push({
      caseId, sourceRow: i + 3, channel,
      brand: cell(pending, i, 2), englishName: cell(pending, i, 3),
      category: cell(pending, i, 4), city: cell(pendingCity, i),
      status: cell(pendingStatus, i), createdAt: cell(pending, i, 1),
      referral: cell(pendingOwnership, i), ownership: cell(pendingOwnership, i, 1),
      updatedAt: cell(pendingOwnership, i, 2),
      stage: cell(pendingDetails, i), duplicateCheck: cell(pendingDetails, i, 2),
      duplicateRating: cell(pendingDetails, i, 3), cleaning: cell(pendingDetails, i, 4),
    })
    onlineCounts[channel]++
  }

  return { groups, onlineCounts, unexpectedChannels, refreshedAt: Date.now() }
}

async function contractSnapshot(refresh) {
  if (loading) return loading
  if (!refresh && snapshot && Date.now() - snapshot.refreshedAt < CACHE_MS) return snapshot
  loading = loadContracts()
    .then(data => (snapshot = data))
    .finally(() => { loading = undefined })
  return loading
}

export async function contractPreview(params) {
  const group = GROUPS.includes(params.get("group")) ? params.get("group") : "promotery"
  const query = (params.get("q") || "").trim().toLowerCase().slice(0, 100)
  const channelFilter = params.getAll("channel")
  const channels = new Set(channelFilter.length ? channelFilter : CHANNELS)
  const { groups, onlineCounts, unexpectedChannels, refreshedAt } = await contractSnapshot(params.get("refresh") === "1")
  const filterFields = ["category", "city", "status", "action", "ownership", "channel", "stage", "duplicateCheck", "duplicateRating", "cleaning", "caseId", "brand", "englishName", "referral"]
  const activeFilters = Object.fromEntries(filterFields.map(field => [field, params.getAll("filter_" + field)]))
  const excludedFilters = Object.fromEntries(filterFields.map(field => [field, params.getAll("exclude_" + field)]))
  const textFields = ["caseId", "brand", "englishName", "referral"]
  const textFilters = Object.fromEntries(textFields.map(field => [field, (params.get("text_" + field) || "").trim().toLowerCase().slice(0, 100)]))
  const dateFrom = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date_from") || "") ? params.get("date_from") : ""
  const dateTo = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date_to") || "") ? params.get("date_to") : ""
  function matches(row, except = "") {
    if (group === "online" && !channels.has(row.channel)) return false
    if (filterFields.some(field => field !== except && activeFilters[field].length && !activeFilters[field].includes(row[field] || ""))) return false
    if (filterFields.some(field => field !== except && excludedFilters[field].includes(row[field] || ""))) return false
    if (textFields.some(field => textFilters[field] && !String(row[field] || "").toLowerCase().includes(textFilters[field]))) return false
    const date = String(row.createdAt || "").slice(0, 10)
    if ((dateFrom || dateTo) && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (dateFrom && date < dateFrom) || (dateTo && date > dateTo))) return false
    return !query || [row.caseId, row.brand, row.englishName, row.category, row.city]
      .some(value => value.toLowerCase().includes(query))
  }
  const options = Object.fromEntries(filterFields.map(field => {
    const counts = new Map()
    for (const row of groups[group]) {
      if (!matches(row, field)) continue
      const value = row[field] || ""
      counts.set(value, (counts.get(value) || 0) + 1)
    }
    for (const value of [...activeFilters[field], ...excludedFilters[field]]) {
      if (!counts.has(value)) counts.set(value, 0)
    }
    return [field, [...counts].map(([value, count]) => ({ value, count }))]
  }))
  const rows = groups[group].filter(row => matches(row))
  const sortFields = ["caseId", "brand", "englishName", "category", "city", "status", "sourceRow", "createdAt", "updatedAt", "referral"]
  const sort = sortFields.includes(params.get("sort")) ? params.get("sort") : "sourceRow"
  const direction = params.get("direction") === "desc" ? -1 : 1
  rows.sort((a, b) => direction * (sort === "sourceRow" ? a.sourceRow - b.sourceRow : String(a[sort] || "").localeCompare(String(b[sort] || ""), "fa", { numeric: true })))
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const requestedPage = Number(params.get("page"))
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, pages)) : 1
  const offset = (page - 1) * PAGE_SIZE
  return {
    counts: Object.fromEntries(GROUPS.map(name => [name, groups[name].length])),
    onlineCounts, unexpectedChannels, options, refreshedAt, count: rows.length, page, pages,
    selectionKeys: rows.map(selectionKey),
    validSelectionKeys: String(refreshedAt) !== params.get("snapshot")
      ? Object.fromEntries(GROUPS.map(name => [name, groups[name].map(selectionKey)]))
      : undefined,
    rows: rows.slice(offset, offset + PAGE_SIZE).map(row => ({ ...row, selectionKey: selectionKey(row) })),
  }
}
