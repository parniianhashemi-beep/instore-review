import { approvedDescriptor, enBrand, enCandidates, enKey, faCandidates, faKey, scope, validNamingValue } from "./naming-v6-rules.js"

export const renameStatus = "ONLINE SITE EXISTS - DUPLICATE NAME KEPT"
export const requestKey = value => String(value ?? "").replace(/\s+/g, "").toUpperCase()
export const namingKey = (value, language) => (language === "fa" ? faKey : enKey)(value)
export const languages = ["fa", "en"]
export const namingModes = ["generate", "fixFA", "fixEN", "fixBoth", "verify"]

export function createNameIndex(data) {
  const banks = {};
  for (const source of ["Venture", "Final", "New Flow"]) {
    const bank = { fa: new Map(), en: new Map() };
    for (const entry of data[source]) {
      for (const lang of languages) {
        const key = entry[lang]
        if (!key) continue
        const owners = bank[lang].get(key) || []
        owners.push({ id: requestKey(entry.id), row: entry.row })
        bank[lang].set(key, owners)
      }
    }
    banks[source] = bank
  }
  return banks
}

export function collision(index, lang, key, row, reserved = new Set()) {
  if (!key) return ""
  if (reserved.has(key)) return "همین پیش‌نمایش"
  const id = requestKey(row.id)
  for (const source of ["Venture", "Final", "New Flow"]) {
    const hits = index[source][lang].get(key) || []
    if (!hits.length) continue
    if (hits.length === 1 && id && hits[0].id === id) continue
    return source
  }
  return ""
}

export function learnApproved(rows, index) {
  const counts = new Map()
  function count(key) { counts.set(key, (counts.get(key) || 0) + 1) }
  for (const row of rows) {
    if (row.p !== "Ready to Live" || row.flagFa || row.flagEn ||
        !row.keyFa || !row.keyEn || faKey(row.currentFa) !== row.keyFa || enKey(row.currentEn) !== row.keyEn ||
        collision(index, "fa", row.keyFa, row) || collision(index, "en", row.keyEn, row)) continue
    const k = scope(row)
    if (validNamingValue(row.currentFa, "fa", row) && row.currentFa === row.brandFA) count(k + "|FA|")
    const brand = enBrand(row.brandEN)
    const descriptor = row.currentEn.startsWith(brand + "-") ? row.currentEn.slice(brand.length + 1) : ""
    if (validNamingValue(row.currentEn, "en", row) && approvedDescriptor(row, "en", descriptor)) count(k + "|EN|" + descriptor)
  }
  return counts
}

export function candidates(row, lang, model = new Map()) {
  return (lang === "fa" ? faCandidates : enCandidates)(row, model)
    .filter(value => validNamingValue(value, lang, row))
}

export function eligible(row, flow, renameIds) {
  if (!requestKey(row.id) || row.p || row.z) return false
  return flow === "rename" ? row.n === renameStatus && renameIds.has(requestKey(row.id)) : !row.n
}

export function planNames(data, flow, mode) {
  const index = createNameIndex(data.banks)
  const profile = learnApproved(data.rows, index)
  const selected = mode === "fixFA" ? ["fa"] : mode === "fixEN" ? ["en"] : languages
  const reserved = { fa: new Set(), en: new Set() }
  const ids = new Map()
  for (const row of data.rows) {
    const id = requestKey(row.id)
    if (id) ids.set(id, (ids.get(id) || 0) + 1)
  }
  const rows = []
  for (const row of data.rows) {
    if (!eligible(row, flow, data.reports)) continue
    const report = data.reports.get(requestKey(row.id))
    const entry = { row: row.row, id: row.id, brandFA: row.brandFA, brandEN: row.brandEN, fields: {},
      purple: flow === "rename" && mode !== "verify" && !row.purple }
    for (const lang of selected) {
      const isFa = lang === "fa"
      const key = isFa ? row.keyFa : row.keyEn
      const flag = isFa ? row.flagFa : row.flagEn
      const previous = isFa ? row.oldFa : row.oldEn
      const current = isFa ? row.currentFa : row.currentEn
      const formula = isFa ? row.formulaFa : row.formulaEn
      const reason = collision(index, lang, key, row)
      const generate = flow === "normal" ? !previous : true
      if (mode === "verify" && !reason && !flag) continue
      if (mode === "generate" && !generate) continue
      if (mode.startsWith("fix") && !reason && !flag) continue
      const field = { previous, current, proposed: "", reason: reason ? "تکراری در " + reason : flag,
        editable: mode !== "verify", manual: "" }
      entry.fields[lang] = field
      if (mode === "verify") continue
      if (ids.get(requestKey(row.id)) !== 1) field.manual = "شناسه در New Flow تکرار شده است."
      else if (formula) field.manual = "سلول مقصد فرمول دارد."
      else if (namingKey(current, lang) !== key || (flag && flag !== "تکراری: " + reason) || (reason && !flag)) {
        field.manual = "کلید یا نتیجهٔ فرمول شیت با منابع تکرار هم‌خوان نیست."
      } else if (flow === "rename" && report?.conflict) field.manual = "پیشنهادهای گزارش برای این شناسه متناقض‌اند."
      if (field.manual) {
        field.editable = false
        continue
      }
      const options = candidates(row, lang, profile)
      const reported = report?.[lang]
      if (reported && options.includes(reported)) options.unshift(reported)
      const proposed = options.find(value => {
        const candidate = namingKey(value, lang)
        return (!reason || candidate !== key) && !collision(index, lang, candidate, row, reserved[lang])
      })
      if (proposed) {
        field.proposed = proposed
        reserved[lang].add(namingKey(proposed, lang))
      } else field.manual = "نام یکتا و معتبر پیدا نشد."
    }
    if (ids.get(requestKey(row.id)) !== 1) entry.purple = false
    if (entry.purple || Object.keys(entry.fields).length) rows.push(entry)
  }
  return rows
}

export function validateNamingEdits(data, planned, edits) {
  const index = createNameIndex(data.banks)
  const byRow = new Map(data.rows.map(row => [row.row, row]))
  const proposed = new Map(planned.map(entry => [entry.row, entry]))
  const reserved = { fa: new Set(), en: new Set() }
  const seen = new Set()
  const changes = []
  const errors = []
  for (const edit of edits) {
    const row = byRow.get(edit?.row)
    const lang = edit?.lang
    const field = languages.includes(lang) && proposed.get(edit?.row)?.fields[lang]
    const value = typeof edit?.value === "string" ? edit.value.trim() : ""
    const key = row?.row + ":" + lang
    if (!row || !field?.editable || seen.has(key) || !validNamingValue(value, lang, row)) {
      errors.push({ row: edit?.row, lang, reason: "نام یا سلول مقصد معتبر نیست." })
      continue
    }
    seen.add(key)
    const reason = collision(index, lang, namingKey(value, lang), row, reserved[lang])
    if (reason) {
      errors.push({ row: row.row, lang, reason: "نام تکراری در " + reason })
      continue
    }
    reserved[lang].add(namingKey(value, lang))
    if (value !== field.previous) changes.push({ row: row.row, lang, value, previous: field.previous })
  }
  return { errors, changes }
}
