import { googleSheetsAccessToken } from "./google-sheets-auth.js"

const GROUPS = ["promotery", "self-signup", "online"]
const CHANNELS = ["IN_STORE,ONLINE", "IN_STORE,ONLINE,SOCIAL"]
const PAGE_SIZE = 30
const CACHE_MS = 5 * 60_000

let snapshot
let loading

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
  const [[dup, dupCity, dupStatus, dupAction, dupOwnership], [review, pending, pendingCity, pendingStatus, pendingChannel]] = await Promise.all([
    readRanges(token, process.env.CONTRACT_DUP_CHECK_SHEET_ID, "Dup Check",
      ["A2:E", "H2:H", "J2:J", "Q2:Q", "Y2:Z"]),
    readRanges(token, process.env.CONTRACT_PENDING_SHEET_ID, "Pending",
      ["B3:E", "M3:Q", "T3:T", "V3:V", "X3:X"]),
  ])

  const groups = { promotery: [], "self-signup": [], online: [] }
  for (let i = 0; i < dup.length; i++) {
    const caseId = cell(dup, i)
    const status = cell(dupStatus, i)
    if (!caseId || status !== "PENDING" || cell(dupOwnership, i, 1) !== "INDIVIDUAL") continue
    const promotery = /^[0-9]{6}$/.test(cell(dupOwnership, i))
    const action = cell(dupAction, i)
    if (!promotery && action === "کنسل شود") continue
    groups[promotery ? "promotery" : "self-signup"].push({
      caseId, sourceRow: i + 2, status, action,
      brand: cell(dup, i, 2), englishName: cell(dup, i, 3),
      category: cell(dup, i, 4), city: cell(dupCity, i),
    })
  }

  const onlineCounts = Object.fromEntries(CHANNELS.map(channel => [channel, 0]))
  for (let i = 0; i < pending.length; i++) {
    const caseId = cell(pending, i)
    const channel = cell(pendingChannel, i)
    if (!caseId || !CHANNELS.includes(channel)) continue
    const checkbox = cell(review, i, 1).toUpperCase()
    if (cell(review, i) || (checkbox && checkbox !== "FALSE") || cell(review, i, 2) || cell(review, i, 3)) continue
    groups.online.push({
      caseId, sourceRow: i + 3, channel,
      brand: cell(pending, i, 2), englishName: cell(pending, i, 3),
      category: cell(pending, i, 4), city: cell(pendingCity, i),
      status: cell(pendingStatus, i),
    })
    onlineCounts[channel]++
  }

  return { groups, onlineCounts, refreshedAt: Date.now() }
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
  const { groups, onlineCounts, refreshedAt } = await contractSnapshot(params.get("refresh") === "1")
  const rows = groups[group].filter(row => {
    if (group === "online" && !channels.has(row.channel)) return false
    return !query || [row.caseId, row.brand, row.englishName, row.category, row.city]
      .some(value => value.toLowerCase().includes(query))
  })
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const requestedPage = Number(params.get("page"))
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, pages)) : 1
  const offset = (page - 1) * PAGE_SIZE
  return {
    counts: Object.fromEntries(GROUPS.map(name => [name, groups[name].length])),
    onlineCounts, refreshedAt, count: rows.length, page, pages,
    rows: rows.slice(offset, offset + PAGE_SIZE),
  }
}
