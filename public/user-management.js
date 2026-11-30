(() => {
  const get = id => document.getElementById("users-" + id);
  const dialog = get("dialog");
  const form = get("form");
  const email = get("email");
  const active = get("active");
  const select = get("existing");
  const save = get("save");
  const status = get("status");
  const controls = [...form.querySelectorAll("[data-permission]")];
  let users = [];
  let editable = false;

  async function request(options) {
    const response = await fetch("/user-management", { cache: "no-store", ...options });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "درخواست انجام نشد.");
    return data;
  }

  function choose() {
    const user = users.find(item => item.email === select.value);
    email.value = user?.email || "";
    email.readOnly = Boolean(user);
    active.checked = user?.active ?? true;
    for (const control of controls) control.checked = Boolean(user?.permissions?.[control.dataset.permission]);
    save.disabled = !editable || Boolean(user?.owner);
    for (const control of [email, active, ...controls]) control.disabled = save.disabled;
  }

  async function load(current = "") {
    const data = await request();
    users = data.users;
    editable = data.editable;
    select.replaceChildren(new Option("افزودن کاربر", ""), ...users.map(user =>
      new Option(user.email + (user.owner ? " · مالک" : user.active ? "" : " · غیرفعال"), user.email)));
    select.value = current;
    choose();
  }

  document.addEventListener("workhub:home", async () => {
    try {
      const response = await fetch("/auth/session", { cache: "no-store" });
      const data = response.ok ? await response.json() : {};
      get("open").hidden = !data.owner;
      for (const card of document.querySelectorAll("[data-workspace]")) {
        const key = card.dataset.workspace === "merchant-matching" ? "merchantRead" : "contractRead";
        card.hidden = Boolean(data.permissions && !data.permissions[key]);
      }
    } catch { get("open").hidden = true; }
  });

  get("open").addEventListener("click", async () => {
    dialog.showModal();
    save.disabled = true;
    status.textContent = "در حال دریافت فهرست…";
    try {
      await load();
      status.textContent = editable ? "" : "محل ذخیرهٔ دسترسی‌ها روی میزبان تنظیم نشده است.";
    } catch (error) { status.textContent = error.message; }
  });

  select.addEventListener("change", choose);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (save.disabled) return;
    const address = email.value.trim().toLowerCase();
    const permissions = Object.fromEntries(controls.map(control => [control.dataset.permission, control.checked]));
    save.disabled = select.disabled = true;
    status.textContent = "در حال ذخیره…";
    try {
      await request({
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address, active: active.checked, permissions }),
      });
      status.textContent = "دسترسی‌ها ذخیره شد.";
      try { await load(address); }
      catch { status.textContent = "دسترسی‌ها ذخیره شد، ولی دریافت فهرست انجام نشد."; }
    } catch (error) { status.textContent = error.message; }
    finally { select.disabled = false; save.disabled = !editable || users.some(user => user.email === select.value && user.owner); }
  });
})();
