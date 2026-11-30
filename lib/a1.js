export function columnIndex(letters) {
  let value = 0
  for (const char of String(letters || "").toUpperCase()) value = value * 26 + (char.charCodeAt(0) - 64)
  return value - 1
}

export function columnLetters(index) {
  let value = index + 1
  let letters = ""
  while (value > 0) {
    const remainder = (value - 1) % 26
    letters = String.fromCharCode(65 + remainder) + letters
    value = Math.floor((value - 1) / 26)
  }
  return letters
}

function parseCell(cell) {
  const match = /^([A-Za-z]*)(\d*)$/.exec(cell || "")
  if (!match) throw new Error("محدودهٔ شیت نامعتبر است.")
  return {
    column: match[1] ? columnIndex(match[1]) : null,
    row: match[2] ? Number(match[2]) - 1 : null,
  }
}

export function parseA1(spec) {
  const text = decodeURIComponent(String(spec || "")).trim()
  const bang = text.lastIndexOf("!")
  const rawSheet = bang >= 0 ? text.slice(0, bang) : ""
  const a1 = bang >= 0 ? text.slice(bang + 1) : text
  const sheet = rawSheet.replace(/^'|'$/g, "").replace(/''/g, "'")
  const [startText, endText] = a1.split(":")
  return { sheet, start: parseCell(startText), end: parseCell(endText || startText) }
}
