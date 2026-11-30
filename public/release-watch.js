(() => {
  const banner = document.createElement("div")
  banner.hidden = true
  banner.setAttribute("role", "alert")
  banner.style.cssText = "position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:#10263fcc;padding:24px"
  banner.innerHTML = '<section style="max-width:460px;background:#fff;color:#172638;border-radius:16px;padding:24px;line-height:1.8;text-align:right"><h2 style="margin:0 0 8px">نسخهٔ جدید لازم است</h2><p id="release-note"></p></section>'
  document.body.append(banner)
  async function check() {
    try {
      const response = await fetch("/desktop-release", { cache: "no-store" })
      if (!response.ok) return
      const data = await response.json()
      if (!data.updateRequired) return
      banner.hidden = false
      document.getElementById("release-note").textContent = "نسخهٔ " + data.published + " در پوشهٔ به‌روزرسانی منتشر شده است. این نسخه را ببندید و نصب‌کنندهٔ جدید را اجرا کنید."
    } catch { /* the update check never blocks work */ }
  }
  check()
  setInterval(check, 60000)
})()
