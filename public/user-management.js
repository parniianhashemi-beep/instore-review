(() => {
  const get = (id) => document.getElementById("users-" + id)
  const dialog = get("dialog")
  const form = get("form")
  const username = get("username")
  const password = get("password")
  const hint = get("password-hint")
  const active = get("active")
  const select = get("existing")
  const save = get("save")
  const status = get("status")
  const controls = [...form.querySelectorAll("[data-permission]")]
  let users = []
  let editable = false

  async function request(options) {
    const response = await fetch("/user-management", { cache: "no-store", ...options })
    const data = await response.json()
    if (!response.ok) throw new Error(data.error || "درخواست انجام نشد.")
    return data
  }

  function choose() {
    const user = users.find((item) => item.username === select.value)
    username.value = user?.username || ""
    username.readOnly = Boolean(user)
    password.value = ""
    password.required = !user
    hint.textContent = user ? "(خالی بماند یعنی همان رمز)" : ""
    active.checked = user?.active ?? true
    for (const control of controls) control.checked = Boolean(user?.permissions?.[control.dataset.permission])
    save.disabled = !editable || Boolean(user?.owner)
    for (const control of [username, password, active, ...controls]) control.disabled = save.disabled
    if (user?.owner) password.disabled = true
  }

  async function load(current = "") {
    const data = await request()
    users = data.users
    editable = data.editable
    select.replaceChildren(new Option("افزودن کاربر", ""), ...users.map((user) =>
      new Option(user.username + (user.owner ? " · ادمین کل" : user.active ? "" : " · غیرفعال"), user.username)))
    select.value = current
    choose()
  }

  document.addEventListener("workhub:home", async () => {
    try {
      const response = await fetch("/auth/session", { cache: "no-store" })
      const data = response.ok ? await response.json() : {}
      get("open").hidden = !data.owner
      for (const card of document.querySelectorAll("[data-access]")) {
        card.hidden = Boolean(data.permissions && !data.permissions[card.dataset.access])
      }
    } catch { get("open").hidden = true }
  })

  get("open").addEventListener("click", async () => {
    dialog.showModal()
    save.disabled = true
    status.textContent = "در حال دریافت فهرست…"
    try {
      await load()
      status.textContent = ""
    } catch (error) { status.textContent = error.message }
  })

  select.addEventListener("change", choose)
  form.addEventListener("submit", async (event) => {
    event.preventDefault()
    if (save.disabled) return
    const permissions = Object.fromEntries(controls.map((control) => [control.dataset.permission, control.checked]))
    save.disabled = select.disabled = true
    status.textContent = "در حال ذخیره…"
    const name = username.value.trim().toLowerCase()
    try {
      await request({
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: name, password: password.value, active: active.checked, permissions }),
      })
      status.textContent = "در شیت ذخیره شد."
      try { await load(name) }
      catch { status.textContent = "ذخیره شد، ولی فهرست دوباره خوانده نشد." }
    } catch (error) { status.textContent = error.message }
    finally {
      select.disabled = false
      save.disabled = !editable || users.some((user) => user.username === select.value && user.owner)
    }
  })
})()
