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
  const format = new Intl.NumberFormat("en-US");
  const summaryFormat = new Intl.NumberFormat("en-US");
  const updatedFormat = new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", {
    year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit",
    hourCycle: "h23", timeZone: "Asia/Tehran",
  });
  function renderLastUpdate(timestamp) {
    const parts = Object.fromEntries(updatedFormat.formatToParts(timestamp).map(part => [part.type, part.value]));
    const label = document.createElement("span");
    label.textContent = "Last update: ";
    const date = document.createElement("bdi");
    date.dir = "ltr";
    const append = value => {
      const segment = document.createElement("span");
      segment.textContent = value;
      date.append(segment);
    };
    append(parts.day + " ");
    const month = document.createElement("span");
    month.dir = "rtl";
    month.textContent = parts.month;
    date.append(month);
    append(` ${parts.year}, ${parts.hour}:${parts.minute}`);
    get("updated").replaceChildren(label, date);
  }
  const filters = Object.fromEntries(Object.keys(sources).map(group => [group, { search: "", page: 1, fields: {} }]));
  const fieldNames = { caseId: "شناسه قرارداد", brand: "نام فارسی", englishName: "نام انگلیسی", referral: "کد ارجاع", category: "دسته", city: "شهر", status: "وضعیت قرارداد", action: "اقدام", ownership: "نوع مالکیت", channel: "نوع قرارداد", stage: "مرحله ورود اطلاعات", duplicateCheck: "بررسی مشابه", duplicateRating: "درجه تشابه", cleaning: "پاک‌سازی" };
  const presetKey = "contract-review-filter-presets-v1";
  function readPresets() {
    try {
      const value = JSON.parse(localStorage.getItem(presetKey) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  }
  function refreshPresets() {
    const select = get("preset-list");
    select.replaceChildren();
    for (const name of Object.keys(readPresets()[activeGroup] || {})) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      select.append(option);
    }
  }
  const filterDialog = get("filter-dialog");
  let availableOptions = {};
  let filterDraft = null;

  function renderFilters(options) {
    availableOptions = options;
    const container = get("filters");
    container.replaceChildren();
    for (const [field, label] of Object.entries(fieldNames)) {
      if (field === "action" && activeGroup === "online") continue;
      if (field === "channel" && activeGroup !== "online") continue;
      const selected = filters[activeGroup].fields[field] || [];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "contract-filter-trigger";
      button.dataset.field = field;
      button.setAttribute("aria-haspopup", "dialog");
      const title = document.createElement("span");
      title.textContent = label;
      button.append(title);
      if (selected.length) {
        const count = document.createElement("span");
        count.className = "contract-filter-trigger-count";
        count.textContent = format.format(selected.length);
        count.setAttribute("aria-label", format.format(selected.length) + " گزینه انتخاب‌شده");
        button.append(count);
        button.classList.add("is-active");
      } else {
        const arrow = document.createElement("span");
        arrow.className = "contract-filter-trigger-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "⌄";
        button.append(arrow);
      }
      button.addEventListener("click", () => openFilter(field));
      container.append(button);
    }
  }

  function openFilter(field) {
    if (filterDialog.open || !fieldNames[field]) return;
    filterDraft = {
      field,
      group: activeGroup,
      values: new Set(filters[activeGroup].fields[field] || []),
      options: (availableOptions[field] || []).map(item => ({ ...item })),
    };
    get("filter-dialog-title").textContent = "فیلتر " + fieldNames[field];
    get("filter-option-search").value = "";
    get("filter-mode").value = filters[activeGroup].modes?.[field] || "include";
    get("filter-order").value = "name";
    renderFilterOptions();
    filterDialog.showModal();
    get("filter-option-search").focus();
  }

  function renderFilterOptions() {
    if (!filterDraft) return;
    const query = get("filter-option-search").value.trim().toLowerCase();
    const order = get("filter-order").value;
    const items = filterDraft.options.filter(item => (item.value || "خالی").toLowerCase().includes(query));
    items.sort((a, b) => order === "count"
      ? b.count - a.count || a.value.localeCompare(b.value, "fa")
      : a.value.localeCompare(b.value, "fa"));
    const list = get("filter-option-list");
    list.replaceChildren();
    for (const item of items.slice(0, 200)) {
      const label = document.createElement("label");
      label.className = "contract-filter-modal-option";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = filterDraft.values.has(item.value);
      const value = document.createElement("bdi");
      value.className = "contract-filter-option-value";
      value.textContent = item.value || "خالی";
      const count = document.createElement("span");
      count.className = "contract-filter-option-records";
      count.textContent = format.format(item.count);
      count.setAttribute("aria-label", format.format(item.count) + " ردیف");
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) filterDraft.values.add(item.value);
        else filterDraft.values.delete(item.value);
        updateFilterDraftCount();
      });
      label.append(checkbox, value, count);
      list.append(label);
    }
    get("filter-no-options").hidden = items.length > 0;
    get("filter-option-limit").hidden = items.length <= 200;
    get("filter-option-limit").textContent = "نمایش ۲۰۰ مورد از " + format.format(items.length) + " گزینه. برای یافتن سایر موارد جست‌وجو کنید.";
    updateFilterDraftCount();
  }

  function updateFilterDraftCount() {
    get("filter-option-count").textContent = format.format(filterDraft.values.size) + " گزینه انتخاب شده";
  }

  get("filter-option-search").addEventListener("input", renderFilterOptions);
  get("filter-order").addEventListener("change", renderFilterOptions);
  get("filter-option-all").addEventListener("click", () => {
    for (const item of filterDraft.options) filterDraft.values.add(item.value);
    renderFilterOptions();
  });
  get("filter-option-clear").addEventListener("click", () => {
    filterDraft.values.clear();
    renderFilterOptions();
  });
  for (const name of ["filter-close", "filter-cancel"]) {
    get(name).addEventListener("click", () => filterDialog.close());
  }
  filterDialog.addEventListener("close", () => { filterDraft = null; });
  get("filter-apply").addEventListener("click", () => {
    if (!filterDraft || filterDraft.group !== activeGroup) { filterDialog.close(); return; }
    const filter = filters[activeGroup];
    filter.fields[filterDraft.field] = [...filterDraft.values];
    filter.modes ||= {};
    filter.modes[filterDraft.field] = get("filter-mode").value;
    filter.page = 1;
    filterDialog.close();
    load();
  });
  function renderActiveFilters() {
    const container = get("active-filters");
    container.replaceChildren();
    const filter = filters[activeGroup];
    for (const [field, values] of Object.entries(filter.fields)) {
      if (!values.length) continue;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.textContent = (fieldNames[field] || field) + " " + (filter.modes?.[field] === "exclude" ? "به‌جز " : "شامل ") + values.map(value => value || "خالی").join("، ") + " ×";
      chip.addEventListener("click", () => { delete filter.fields[field]; filter.page = 1; load(); });
      container.append(chip);
    }
    for (const [field, value] of Object.entries(filter.texts || {})) {
      if (!value) continue;
      const names = { caseId: "شناسه", brand: "نام فارسی", englishName: "نام انگلیسی", referral: "کد ارجاع" };
      const chip = document.createElement("button"); chip.type = "button";
      chip.textContent = names[field] + ": " + value + " ×";
      chip.addEventListener("click", () => { delete filter.texts[field]; updateGroup(); filter.page = 1; load(); });
      container.append(chip);
    }
    for (const [field, value] of Object.entries(filter.dates || {})) {
      if (!value) continue;
      const chip = document.createElement("button"); chip.type = "button";
      chip.textContent = (field === "from" ? "از تاریخ " : "تا تاریخ ") + value + " ×";
      chip.addEventListener("click", () => { delete filter.dates[field]; updateGroup(); filter.page = 1; load(); });
      container.append(chip);
    }
    if (filter.search) {
      const chip = document.createElement("button"); chip.type = "button";
      chip.textContent = "جست‌وجو: " + filter.search + " ×";
      chip.addEventListener("click", () => { filter.search = ""; updateGroup(); filter.page = 1; load(); });
      container.append(chip);
    }
  }
  let activeGroup = "promotery";
  let activeRequest;
  let searchTimer;
  let loaded = false;
  const selections = Object.fromEntries(Object.keys(sources).map(group => [group, new Set()]));
  let currentKeys = [];
  let currentSnapshot = null;
  let lastCount = 0;
  let currentTab = "filters";
  function updateSelection() {
    get("selected-count").textContent = format.format(selections[activeGroup].size) + " انتخاب شده";
  }
  const tabButtons = [...workspace.querySelectorAll("[data-contract-tab]")];
  for (const button of tabButtons) {
    button.addEventListener("click", () => {
      const tab = button.dataset.contractTab;
      currentTab = tab;
      for (const item of tabButtons) item.setAttribute("aria-pressed", item === button);
      get("main-panel").hidden = tab === "reports" || tab === "history";
      get("reports").hidden = tab !== "reports";
      get("history").hidden = tab !== "history";
      get("filter-panel").hidden = tab !== "filters";
      get("column-picker").hidden = tab !== "preview";
    });
  }

  function updateGroup() {
    const [source, destination] = sources[activeGroup];
    get("sheets").replaceChildren("مبدأ ", isolated(source), " · مقصد انتقال ", isolated(destination));
    get("required-rules").textContent = activeGroup === "online"
      ? "شرط اصلی: قراردادهای بررسی‌نشدهٔ آنلاین و حضوری."
      : activeGroup === "promotery"
        ? "شرط اصلی: PENDING، INDIVIDUAL و کد ارجاع شش‌رقمی."
        : "شرط اصلی: PENDING، INDIVIDUAL و کد ارجاع غیر شش‌رقمی.";
    get("channels").hidden = activeGroup !== "online";
    get("extra-heading").textContent = activeGroup === "online" ? "نوع قرارداد" : "اقدام";
    search.value = filters[activeGroup].search;
    for (const input of workspace.querySelectorAll("[data-text-filter]")) input.value = filters[activeGroup].texts?.[input.dataset.textFilter] || "";
    for (const input of workspace.querySelectorAll("[data-date-filter]")) input.value = filters[activeGroup].dates?.[input.dataset.dateFilter] || "";
    refreshPresets();
    updateSelection();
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
    let removedSelections = 0;
    if (currentSnapshot !== null && currentSnapshot !== data.refreshedAt) {
      for (const [group, selected] of Object.entries(selections)) {
        const valid = new Set(data.validSelectionKeys?.[group] || []);
        for (const key of selected) if (!valid.has(key)) { selected.delete(key); removedSelections++; }
      }
    }
    currentSnapshot = data.refreshedAt;
    currentKeys = data.selectionKeys || [];
    lastCount = data.count;
    updateSelection();
    renderFilters(data.options || {});
    renderActiveFilters();
    const total = data.counts.promotery + data.counts["self-signup"] + data.counts.online;
    for (const [id, value] of Object.entries({
      total, promotery: data.counts.promotery, self: data.counts["self-signup"],
      online: data.onlineCounts["IN_STORE,ONLINE"], social: data.onlineCounts["IN_STORE,ONLINE,SOCIAL"],
    })) document.getElementById("summary-" + id).textContent = summaryFormat.format(value);
    const unexpected = Object.entries(data.unexpectedChannels || {});
    const warning = get("unexpected");
    warning.hidden = unexpected.length === 0;
    warning.textContent = unexpected.length ? "نوع قرارداد نامشخص در Pending: " + unexpected.map(([name, count]) => name + " (" + format.format(count) + ")").join("، ") : "";
    for (const button of buttons) {
      button.querySelector("strong").textContent = format.format(data.counts[button.dataset.contractGroup]);
    }
    for (const input of channelOptions) {
      input.parentElement.querySelector("span").textContent = format.format(data.onlineCounts[input.value]);
    }
    renderLastUpdate(data.refreshedAt);
    get("rows").replaceChildren(...data.rows.map(row => {
      const tr = document.createElement("tr");
      const key = row.selectionKey;
      const select = document.createElement("input");
      select.type = "checkbox";
      select.setAttribute("aria-label", "انتخاب قرارداد " + row.caseId);
      select.checked = selections[activeGroup].has(key);
      select.addEventListener("change", () => {
        if (select.checked) selections[activeGroup].add(key);
        else selections[activeGroup].delete(key);
        updateSelection();
      });
      tr.insertCell().append(select);
      const values = [row.caseId, row.brand, row.englishName, row.category, row.city, row.status,
        channelLabels[row.channel] || row.action, row.createdAt, row.referral, row.updatedAt, format.format(row.sourceRow)];
      for (const value of values) tr.insertCell().append(isolated(value || "—"));
      return tr;
    }));
    applyColumnVisibility();
    const filter = filters[activeGroup];
    filter.page = data.page;
    get("page-number").textContent = `صفحهٔ ${format.format(data.page)} از ${format.format(data.pages)}`;
    get("prev").disabled = data.page <= 1;
    get("next").disabled = data.page >= data.pages;
    get("results").hidden = !data.count;
    status.textContent = (data.count ? `${format.format(data.count)} قرارداد در این فهرست` : "با فیلتر فعلی قراردادی پیدا نشد.")
      + (removedSelections ? ` ${format.format(removedSelections)} انتخاب به دلیل تغییر اطلاعات مبدأ برداشته شد.` : "");
  }
  function applyColumnVisibility() {
    for (const input of workspace.querySelectorAll("[data-column]")) {
      const index = Number(input.dataset.column) + 1;
      for (const cell of workspace.querySelectorAll("#contract-results tr > :nth-child(" + index + ")")) cell.hidden = !input.checked;
    }
  }
  get("column-picker").addEventListener("change", applyColumnVisibility);
  const table = get("table");
  table.style.tableLayout = "fixed";
  for (const header of table.querySelectorAll("thead th")) {
    const grip = document.createElement("span");
    grip.className = "contract-column-grip";
    grip.setAttribute("aria-hidden", "true");
    grip.title = "برای تغییر عرض ستون بکشید";
    grip.addEventListener("pointerdown", event => {
      event.preventDefault();
      const startX = event.clientX;
      const startWidth = header.getBoundingClientRect().width;
      const startTableWidth = table.getBoundingClientRect().width;
      grip.setPointerCapture(event.pointerId);
      const move = current => {
        const width = Math.max(70, startWidth + (startX - current.clientX));
        header.style.width = width + "px";
        table.style.width = Math.max(1450, startTableWidth + width - startWidth) + "px";
      };
      const finish = () => {
        grip.removeEventListener("pointermove", move);
        grip.removeEventListener("pointerup", finish);
        grip.removeEventListener("pointercancel", finish);
      };
      grip.addEventListener("pointermove", move);
      grip.addEventListener("pointerup", finish);
      grip.addEventListener("pointercancel", finish);
    });
    header.append(grip);
  }
  for (const button of workspace.querySelectorAll("[data-open-filter]")) {
    button.addEventListener("click", () => {
      openFilter(button.dataset.openFilter);
    });
  }
  for (const button of workspace.querySelectorAll("[data-open-text], [data-open-date], [data-open-extra]")) {
    button.addEventListener("click", () => {
      if (button.hasAttribute("data-open-extra")) {
        openFilter(activeGroup === "online" ? "channel" : "action");
        return;
      }
      if (button.hasAttribute("data-open-text")) {
        openFilter(button.dataset.openText);
        return;
      }
      tabButtons.find(item => item.dataset.contractTab === "filters").click();
      const target = button.hasAttribute("data-open-date")
          ? workspace.querySelector('[data-date-filter="from"]')
          : workspace.querySelector('[data-text-filter="' + button.dataset.openText + '"]');
      if (target) { if (target.tagName === "DETAILS") target.open = true; target.scrollIntoView({ block: "center" }); target.focus(); }
    });
  }

  async function load(force = false) {
    clearTimeout(searchTimer);
    activeRequest?.abort();
    get("pre-transfer").hidden = true;
    for (const id of ["return-filters", "cancel-preview", "copy-preview", "confirm-transfer"]) get(id).hidden = true;
    const dates = filters[activeGroup].dates || {};
    if (dates.from && dates.to && dates.from > dates.to) {
      activeRequest = undefined;
      refresh.disabled = false;
      loaded = false;
      status.dataset.error = "true";
      status.textContent = "تاریخ شروع باید قبل از تاریخ پایان یا برابر آن باشد.";
      get("results").hidden = true;
      get("select-all").disabled = true;
      get("transfer-preview").disabled = true;
      return;
    }
    const controller = new AbortController();
    activeRequest = controller;
    const { page, search: query } = filters[activeGroup];
    const params = new URLSearchParams({ group: activeGroup, page, q: query });
    if (currentSnapshot !== null) params.set("snapshot", String(currentSnapshot));
    for (const [field, values] of Object.entries(filters[activeGroup].fields)) {
      const param = filters[activeGroup].modes?.[field] === "exclude" ? "exclude_" + field : "filter_" + field;
      for (const value of values) params.append(param, value);
    }
    for (const [field, value] of Object.entries(filters[activeGroup].texts || {})) if (value) params.set("text_" + field, value);
    for (const [field, value] of Object.entries(filters[activeGroup].dates || {})) if (value) params.set("date_" + field, value);
    if (filters[activeGroup].sort) params.set("sort", filters[activeGroup].sort);
    if (filters[activeGroup].direction) params.set("direction", filters[activeGroup].direction);
    if (force) params.set("refresh", "1");
    if (activeGroup === "online") {
      const checked = channelOptions.filter(input => input.checked);
      for (const input of checked) params.append("channel", input.value);
      if (!checked.length) params.append("channel", "none");
    }

    refresh.disabled = true;
    if (force) { get("refresh-progress").hidden = false; get("refresh-progress").textContent = "0%"; }
    status.textContent = "در حال دریافت قراردادها…";
    status.dataset.error = "false";
    get("results").hidden = true;
    get("select-all").disabled = true;
    get("transfer-preview").disabled = true;
    get("preset-apply").disabled = true;
    get("preset-update").disabled = true;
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
      if (force) get("refresh-progress").textContent = "100%";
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
        get("select-all").disabled = !loaded;
        get("transfer-preview").disabled = !loaded;
        get("preset-apply").disabled = !loaded;
        get("preset-update").disabled = !loaded;
        if (force) setTimeout(() => { get("refresh-progress").hidden = true; }, 1000);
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
    get("select-all").disabled = true;
    get("transfer-preview").disabled = true;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(load, 300);
  });
  get("text-filters").addEventListener("input", event => {
    const filter = filters[activeGroup];
    if (event.target.dataset.textFilter) {
      filter.texts ||= {};
      filter.texts[event.target.dataset.textFilter] = event.target.value;
    } else if (event.target.dataset.dateFilter) {
      filter.dates ||= {};
      filter.dates[event.target.dataset.dateFilter] = event.target.value;
    } else return;
    filter.page = 1;
    activeRequest?.abort();
    get("select-all").disabled = true;
    get("transfer-preview").disabled = true;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(load, 300);
  });
  get("channels").addEventListener("change", () => {
    filters.online.page = 1;
    load();
  });
  get("prev").addEventListener("click", () => { filters[activeGroup].page--; load(); });
  get("next").addEventListener("click", () => { filters[activeGroup].page++; load(); });
  for (const button of workspace.querySelectorAll("[data-sort]")) {
    button.addEventListener("click", () => {
      const filter = filters[activeGroup];
      filter.direction = filter.sort === button.dataset.sort && filter.direction !== "desc" ? "desc" : "asc";
      filter.sort = button.dataset.sort;
      filter.page = 1;
      load();
    });
  }
  get("select-all").addEventListener("click", () => {
    for (const key of currentKeys) selections[activeGroup].add(key);
    load();
  });
  get("clear-selection").addEventListener("click", () => {
    selections[activeGroup].clear();
    load();
  });
  get("transfer-preview").addEventListener("click", () => {
    const report = get("pre-transfer");
    report.hidden = false;
    const matchingSelected = currentKeys.filter(key => selections[activeGroup].has(key)).length;
    const filterSummary = Object.entries(filters[activeGroup].fields)
      .filter(([, values]) => values.length)
      .map(([field, values]) => (fieldNames[field] || field) + " " + (filters[activeGroup].modes?.[field] === "exclude" ? "به‌جز " : "شامل ") + values.map(value => value || "خالی").join("، "))
      .join(" | ");
    const textSummary = Object.entries(filters[activeGroup].texts || {}).filter(([, value]) => value)
      .map(([field, value]) => ({ caseId: "شناسه", brand: "نام فارسی", englishName: "نام انگلیسی", referral: "کد ارجاع" }[field] || field) + ": " + value).join("، ");
    const dates = filters[activeGroup].dates || {};
    const channelSummary = activeGroup === "online" ? channelOptions.filter(input => input.checked).map(input => channelLabels[input.value]).join("، ") || "هیچ‌کدام" : "—";
    report.textContent = "پیش‌نمایش انتقال · گروه " + activeGroup
      + " · نتایج فیلتر " + format.format(lastCount)
      + " · انتخاب‌شده " + format.format(selections[activeGroup].size)
      + " · انتخاب‌شده در نتایج فعلی " + format.format(matchingSelected)
      + " · مقصد " + sources[activeGroup][1]
      + " · فیلترها " + (filterSummary || "بدون فیلتر انتخابی")
      + " · فیلترهای متنی " + (textSummary || "ندارد")
      + " · نوع قرارداد " + channelSummary
      + " · تاریخ ایجاد از " + (dates.from || "ابتدا") + " تا " + (dates.to || "اکنون")
      + " · جست‌وجو " + (filters[activeGroup].search || "ندارد")
      + " · تعداد واجد شرایط انتخاب‌شده در دادهٔ فعلی " + format.format(selections[activeGroup].size)
      + " · تعداد نهایی انتقال، موارد تکراری و نیازمند بررسی: تعیین نشده."
      + " · این گزارش آزمایشی است و پیش از انتقال واقعی باید داده‌ها دوباره بررسی و گزارش تأیید شود.";
    for (const id of ["return-filters", "cancel-preview", "copy-preview", "confirm-transfer"]) get(id).hidden = false;
    tabButtons.find(button => button.dataset.contractTab === "reports").click();
  });
  get("return-filters").addEventListener("click", () => tabButtons.find(button => button.dataset.contractTab === "filters").click());
  get("cancel-preview").addEventListener("click", () => {
    get("pre-transfer").hidden = true;
    for (const id of ["return-filters", "cancel-preview", "copy-preview", "confirm-transfer"]) get(id).hidden = true;
    tabButtons.find(button => button.dataset.contractTab === "filters").click();
  });
  get("copy-preview").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(get("pre-transfer").textContent); get("copy-preview").textContent = "کپی شد"; }
    catch { get("copy-preview").textContent = "کپی انجام نشد"; }
  });
  refresh.addEventListener("click", () => load(true));
  get("preset-save").addEventListener("click", () => {
    const name = get("preset-name").value.trim();
    if (!name || ["__proto__", "prototype", "constructor"].includes(name)) { status.textContent = "نام دیگری برای تنظیم فیلتر وارد کنید."; return; }
    const presets = readPresets();
    presets[activeGroup] ||= {};
    presets[activeGroup][name] = { search: filters[activeGroup].search, fields: filters[activeGroup].fields, modes: filters[activeGroup].modes || {}, texts: filters[activeGroup].texts || {}, dates: filters[activeGroup].dates || {}, channels: channelOptions.filter(input => input.checked).map(input => input.value) };
    try { localStorage.setItem(presetKey, JSON.stringify(presets)); refreshPresets(); get("preset-list").value = name; }
    catch { status.textContent = "ذخیرهٔ تنظیم فیلتر انجام نشد."; }
  });
  get("preset-update").addEventListener("click", () => {
    const name = get("preset-list").value;
    if (!name) { status.textContent = "ابتدا یک تنظیم ذخیره‌شده را انتخاب کنید."; return; }
    get("preset-name").value = name;
    get("preset-save").click();
  });
  get("preset-apply").addEventListener("click", () => {
    const preset = readPresets()[activeGroup]?.[get("preset-list").value];
    if (!preset) return;
    filters[activeGroup] = { search: preset.search || "", fields: preset.fields || {}, modes: preset.modes || {}, texts: preset.texts || {}, dates: preset.dates || {}, page: 1 };
    if (activeGroup === "online" && preset.channels) for (const input of channelOptions) input.checked = preset.channels.includes(input.value);
    updateGroup();
    load();
  });
  get("preset-delete").addEventListener("click", () => {
    const presets = readPresets();
    if (!presets[activeGroup]) return;
    delete presets[activeGroup][get("preset-list").value];
    try { localStorage.setItem(presetKey, JSON.stringify(presets)); refreshPresets(); }
    catch { status.textContent = "حذف تنظیم فیلتر انجام نشد."; }
  });
  get("filter-reset").addEventListener("click", () => {
    filters[activeGroup] = { search: "", fields: {}, page: 1 };
    updateGroup();
    for (const input of channelOptions) input.checked = true;
    load();
  });
  workspace.addEventListener("contract-preview:open", () => {
    if (!loaded && !activeRequest) load();
  });
  updateGroup();
  get("column-picker").hidden = currentTab !== "preview";
})();
