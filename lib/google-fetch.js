import { currentSession } from "./request-context.js"

export async function googleFetch(url, options = {}) {
  if (process.env.LONGTAIL_MOCK === "1") {
    const { mockSheetsFetch } = await import("./mock-sheets.js")
    return mockSheetsFetch(String(url), options)
  }
  const scriptUrl = String(process.env.LONGTAIL_SCRIPT_URL || "").trim()
  if (scriptUrl) return scriptFetch(scriptUrl, String(url), options)
  return fetch(url, options)
}

async function scriptFetch(scriptUrl, url, options) {
  const token = currentSession()?.token || ""
  if (!token) {
    const error = new Error("نشست شیت پیدا نشد.")
    error.status = 401
    throw error
  }
  const response = await postScript(scriptUrl, {
    action: "sheets",
    token,
    method: options.method || "GET",
    url,
    body: options.body ? JSON.parse(options.body) : null,
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || payload.ok === false) {
    return {
      ok: false,
      status: payload.status || response.status || 502,
      async text() { return JSON.stringify(payload.body || { error: { message: payload.error || "شیت در دسترس نیست." } }) },
    }
  }
  return {
    ok: true,
    status: payload.status || 200,
    async text() { return JSON.stringify(payload.body || {}) },
    async json() { return payload.body || {} },
  }
}

export async function postScript(scriptUrl, payload) {
  const body = JSON.stringify(payload)
  let current = scriptUrl
  for (let hop = 0; hop < 5; hop += 1) {
    const response = await fetch(current, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      redirect: "manual",
    })
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location")
      if (!location) break
      current = new URL(location, current).href
      continue
    }
    return response
  }
  throw new Error("پاسخ سرویس شیت ناقص بود.")
}
