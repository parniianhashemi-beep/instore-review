(() => {
  const workspace = document.getElementById("contract-review-workspace");
  const get = name => document.getElementById("contract-" + name);
  const buttons = [...workspace.querySelectorAll("[data-contract-group]")];
  const search = get("search");
  const channelOptions = [...get("channels").querySelectorAll("input")];
  const refresh = get("refresh");
  const status = get("status");
  const sources = {
    promotery: ["Dup Check", "SMR"],
    "self-signup": ["Dup Check", "SMR-Extra"],
    online: ["Pending", "SMR-Online/Instore"],
  };
  const channelLabels = {
    "IN_STORE,ONLINE": "Online / Instore",
    "IN_STORE,ONLINE,SOCIAL": "Online / Instore / Social",
  };
  const format = new Intl.NumberFormat("fa-IR");
  const updatedFormat = new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran",
  });
  const filters = Object.fromEntries(Object.keys(sources).map(group => [group, { search: "", page: 1 }]));
  let activeGroup = "promotery";
  let activeRequest;
  let searchTimer;
  let loaded = false;

  function updateGroup() {
    const [source, destination] = sources[activeGroup];
    get("sheets").replaceChildren("مبدأ ", isolated(source), " · مقصد انتقال ", isolated(destination));
    get("channels").hidden = activeGroup !== "online";
    get("extra-heading").textContent = activeGroup === "online" ? "نوع قرارداد" : "اقدام";
    search.value = filters[activeGroup].search;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", button.dataset.contractGroup === activeGroup);
    }
  }

  function isolated(value) {
    const text = document.createElement("bdi");
    text.textContent = value;
    return text;
  }

  function render(data) {
    for (const button of buttons) {
      button.querySelector("strong").textContent = format.format(data.counts[button.dataset.contractGroup]);
    }
    for (const input of channelOptions) {
      input.parentElement.querySelector("span").textContent = format.format(data.onlineCounts[input.value]);
    }
    get("updated").textContent = "آخرین دریافت داده‌ها " + updatedFormat.format(data.refreshedAt);
    get("rows").replaceChildren(...data.rows.map(row => {
      const tr = document.createElement("tr");
      const values = [row.caseId, row.brand, row.englishName, row.category, row.city, row.status,
        channelLabels[row.channel] || row.action, format.format(row.sourceRow)];
      for (const value of values) tr.insertCell().append(isolated(value || "—"));
      return tr;
    }));
    const filter = filters[activeGroup];
    filter.page = data.page;
    get("page-number").textContent = `صفحهٔ ${format.format(data.page)} از ${format.format(data.pages)}`;
    get("prev").disabled = data.page <= 1;
    get("next").disabled = data.page >= data.pages;
    get("results").hidden = !data.count;
    status.textContent = data.count ? `${format.format(data.count)} قرارداد در این فهرست` : "با فیلتر فعلی قراردادی پیدا نشد.";
  }

  async function load(force = false) {
    clearTimeout(searchTimer);
    activeRequest?.abort();
    const controller = new AbortController();
    activeRequest = controller;
    const { page, search: query } = filters[activeGroup];
    const params = new URLSearchParams({ group: activeGroup, page, q: query });
    if (force) params.set("refresh", "1");
    if (activeGroup === "online") {
      const checked = channelOptions.filter(input => input.checked);
      for (const input of checked) params.append("channel", input.value);
      if (!checked.length) params.append("channel", "none");
    }

    refresh.disabled = true;
    status.textContent = "در حال دریافت قراردادها…";
    status.dataset.error = "false";
    get("results").hidden = true;
    get("sign-in").hidden = true;
    try {
      const response = await fetch("/contract-preview?" + params, { signal: controller.signal });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        get("sign-in").hidden = response.status !== 401;
        throw new Error(data.error || "دریافت قراردادها انجام نشد.");
      }
      render(data);
      loaded = true;
    } catch (error) {
      if (controller.signal.aborted) return;
      loaded = false;
      status.dataset.error = "true";
      status.textContent = /[\u0600-\u06ff]/.test(error.message)
        ? error.message
        : "اتصال برقرار نشد. دوباره تلاش کنید.";
    } finally {
      if (activeRequest === controller) {
        activeRequest = undefined;
        refresh.disabled = false;
      }
    }
  }

  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (activeGroup === button.dataset.contractGroup) return;
      activeGroup = button.dataset.contractGroup;
      updateGroup();
      load();
    });
  }
  search.addEventListener("input", () => {
    filters[activeGroup].search = search.value;
    filters[activeGroup].page = 1;
    activeRequest?.abort();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(load, 300);
  });
  get("channels").addEventListener("change", () => {
    filters.online.page = 1;
    load();
  });
  get("prev").addEventListener("click", () => { filters[activeGroup].page--; load(); });
  get("next").addEventListener("click", () => { filters[activeGroup].page++; load(); });
  refresh.addEventListener("click", () => load(true));
  workspace.addEventListener("contract-preview:open", () => {
    if (!loaded && !activeRequest) load();
  });
  updateGroup();
})();
