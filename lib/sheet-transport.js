let installed = false

export function installSheetTransport() {
  if (installed) return
  installed = true
  if (process.env.LONGTAIL_MOCK !== "1" && !process.env.LONGTAIL_SCRIPT_URL) return
  const original = globalThis.fetch.bind(globalThis)
  globalThis.fetch = async (input, init = {}) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    if (!href.startsWith("https://sheets.googleapis.com/")) return original(input, init)
    if (process.env.LONGTAIL_MOCK === "1") {
      const { mockSheetsFetch } = await import("./mock-sheets.js")
      return mockSheetsFetch(href, init)
    }
    const { postScript } = await import("./google-fetch.js")
    const token = init.headers?.Authorization || init.headers?.authorization || ""
    const response = await postScript(process.env.LONGTAIL_SCRIPT_URL, {
      action: "sheets",
      token: String(token).replace(/^Bearer\s+/i, ""),
      method: init.method || "GET",
      url: href,
      body: init.body ? JSON.parse(init.body) : null,
    })
    const payload = await response.json().catch(() => ({}))
    const body = payload.body || { error: { message: payload.error || "شیت در دسترس نیست." } }
    return {
      ok: response.ok && payload.ok !== false,
      status: payload.status || response.status,
      async text() { return JSON.stringify(body) },
      async json() { return body },
    }
  }
}
