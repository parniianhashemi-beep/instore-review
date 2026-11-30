let installed = false

function hostOf(href) {
  try { return new URL(href).host }
  catch { return "" }
}

export function installSheetTransport() {
  if (installed) return
  installed = true
  const original = globalThis.fetch.bind(globalThis)
  globalThis.fetch = async (input, init = {}) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    if (process.env.LONGTAIL_MOCK === "1" && href.includes("sheets.googleapis.com")) {
      const { mockSheetsFetch } = await import("./mock-sheets.js")
      return mockSheetsFetch(href, init)
    }
    try {
      return await original(input, init)
    } catch (error) {
      const host = hostOf(href)
      if (host === "drive.googleapis.com") {
        const wrapped = new Error("DRIVE_UNAVAILABLE")
        wrapped.code = "DRIVE_UNAVAILABLE"
        wrapped.status = 403
        throw wrapped
      }
      if (host === "oauth2.googleapis.com" || host === "sheets.googleapis.com" || host === "www.googleapis.com" || host === "accounts.google.com") {
        const wrapped = new Error(`اتصال به ${host} برقرار نشد. باز شدن صفحهٔ شیت در مرورگر به‌معنی باز بودن همین آدرس نیست.`)
        wrapped.status = 503
        wrapped.host = host
        throw wrapped
      }
      throw error
    }
  }
}
