(() => {
  const icons = {
    home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
    guide: '<path d="M12 6c-2.5-2-5.5-2-9-1v14c3.5-1 6.5-1 9 1 2.5-2 5.5-2 9-1V5c-3.5-1-6.5-1-9 1zm0 0v14"/>',
    settings: '<path d="m10 3-.6 2.2-1.5.8-2.2-.6-2 3.4 1.7 1.6v1.8l-1.7 1.6 2 3.4 2.2-.6 1.5.8.6 2.2h4l.6-2.2 1.5-.8 2.2.6 2-3.4-1.7-1.6v-1.8l1.7-1.6-2-3.4-2.2.6-1.5-.8L14 3z"/><circle cx="12" cy="11.3" r="2.6"/>',
  };

  function control(icon, label, href) {
    const element = document.createElement(href ? "a" : "button");
    element.className = "task-header-button";
    if (href) element.href = href;
    else element.type = "button";
    element.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[icon]}</svg><span>${label}</span>`;
    return element;
  }

  function navigateHome(event) {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (window.parent !== window) {
      event.preventDefault();
      window.parent.postMessage({ type: "personal-work-hub:navigate-home" }, location.origin);
    } else if (!event.currentTarget.dispatchEvent(new Event("task-header:home", { bubbles: true, cancelable: true }))) {
      event.preventDefault();
    }
  }

  function settingsDialog(module) {
    const dialog = document.createElement("dialog");
    dialog.className = "task-header-dialog";
    dialog.dir = "rtl";
    dialog.setAttribute("aria-label", "تنظیمات ماژول");
    dialog.innerHTML = '<h2>تنظیمات ماژول</h2><p role="status"></p><ul hidden></ul><form method="dialog"><button>بستن</button></form>';
    document.body.append(dialog);
    const status = dialog.querySelector("p");
    const details = dialog.querySelector("ul");
    let request;
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      request?.abort();
      details.replaceChildren();
    });
    return async () => {
      if (dialog.open) return;
      const controller = new AbortController();
      request?.abort();
      request = controller;
      details.replaceChildren();
      details.hidden = true;
      status.textContent = "در حال بررسی دسترسی…";
      dialog.showModal();
      try {
        const response = await fetch("/task-settings?module=" + encodeURIComponent(module), { signal: controller.signal, cache: "no-store" });
        if (controller.signal.aborted || !dialog.open) return;
        if (!response.ok) {
          status.textContent = response.status === 401 ? "با حساب مدیریتی مجاز وارد شوید."
            : response.status === 403 ? "حساب شما اجازهٔ مشاهدهٔ تنظیمات این ماژول را ندارد."
            : "خواندن تنظیمات انجام نشد.";
          return;
        }
        const { settings } = await response.json();
        if (request !== controller || !dialog.open) return;
        for (const [name, value] of settings) {
          const item = document.createElement("li");
          item.textContent = name + " — " + value;
          details.append(item);
        }
        status.textContent = "";
        details.hidden = false;
      } catch (error) {
        if (error.name !== "AbortError") status.textContent = "خواندن تنظیمات انجام نشد.";
      }
    };
  }

  for (const header of document.querySelectorAll("[data-task-header]")) {
    const module = header.dataset.taskHeader;
    const title = header.querySelector("h1");
    const extra = header.querySelector("[data-task-header-extra]");
    const logo = document.createElement("a");
    logo.href = "/";
    logo.className = "task-header-logo";
    logo.setAttribute("aria-label", "صفحهٔ خانه");
    logo.innerHTML = '<img src="/snapp-pay-logo-header.png" alt="SnappPay">';
    const back = control("home", "بازگشت", "/");
    const help = control("guide", "راهنما");
    help.id = "help-toggle";
    const guide = header.dataset.taskGuide && document.getElementById(header.dataset.taskGuide);
    if (guide) help.addEventListener("click", () => guide.showModal());
    const settings = control("settings", "تنظیمات");
    settings.addEventListener("click", settingsDialog(module));
    for (const link of [logo, back]) link.addEventListener("click", navigateHome);
    const tools = document.createElement("div");
    tools.className = "task-header-tools";
    tools.append(logo, back, help, settings);
    if (extra) tools.append(extra);
    title.classList.add("task-header-title");
    const inner = document.createElement("div");
    inner.className = "task-header-inner";
    inner.dir = "ltr";
    inner.append(tools, title);
    header.append(inner);
  }
})();
