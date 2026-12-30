/* Component functions. Each returns HTML that uses the classes in css/components.css. */
(() => {
  const { rules } = OT;
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );

  const icon = (name, small = false) =>
    `<svg class="icon${small ? " icon--small" : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${OT.icons[name]}</svg>`;

  /** The mark: a day dial, with the late part standing out. */
  const logo = (size = 26) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 26 26" fill="none" stroke-width="3.6" stroke-linecap="round" aria-hidden="true"><path d="M16.9 4.300a9.500 9.500 0 1 1-10.600 1.900" stroke="var(--brand)"/><path d="M10.700 3.800a9.500 9.500 0 0 1 1.700-.3" stroke="var(--late)"/><path d="M13 8.800V13l2.800 1.900" stroke="var(--brand)" stroke-width="2.800" stroke-linejoin="round"/></svg>`;
  const brand = () => `<span class="brand">${logo()}<span>Office Tracker</span></span>`;

  /** action runs OT.actions[action]. data becomes data-* attributes. */
  const attributes = (action, data = {}) =>
    (action ? ` data-action="${action}"` : "") +
    Object.entries(data)
      .map(([key, value]) => ` data-${key}="${escape(value)}"`)
      .join("");

  const button = (
    label,
    {
      kind = "secondary",
      action,
      data,
      iconName,
      large,
      wide,
      disabled,
      busy,
      type = "button",
    } = {},
  ) =>
    `<button type="${type}" class="button button--${kind}${large ? " button--large" : ""}${wide ? " button--wide" : ""}"${attributes(action, data)}${disabled ? " disabled" : ""}${busy ? ' aria-busy="true"' : ""}>${iconName ? icon(iconName, true) : ""}${label}</button>`;

  const iconButton = (iconName, label, { action, data, disabled, menu } = {}) =>
    `<button type="button" class="icon-button" aria-label="${escape(label)}" title="${escape(label)}"${attributes(action, data)}${disabled ? " disabled" : ""}${menu ? ' aria-haspopup="menu" aria-expanded="false"' : ""}>${icon(iconName)}</button>`;

  /** Browsers show times and dates in the device's format. This shows ours until the field is in use. */
  const pickerText = (type, value) => {
    if (!value) return "";
    return type === "time"
      ? rules.time(rules.fromInput(value))
      : `${rules.shortDate(value).replace(/([a-z]{3})[a-z]*$/i, "$1")} ${value.slice(0, 4)}`;
  };
  const picker = (type, value, input) =>
    type === "time" || type === "date"
      ? `<span class="picker" data-text="${pickerText(type, value)}">${input}</span>`
      : input;
  document.addEventListener("input", ({ target }) => {
    const wrapper = target.closest(".picker");
    if (wrapper) wrapper.dataset.text = pickerText(target.type, target.value);
  });

  const field = (
    id,
    label,
    {
      type = "text",
      value = "",
      hint = "",
      error = "",
      showError = false,
      placeholder = "",
      autocomplete = "off",
      inputmode = "",
      disabled = false,
      attrs = "",
    } = {},
  ) =>
    `<div class="field${showError ? " field--error" : ""}"><label class="field__label" for="${id}">${label}</label>${picker(type, value, `<input class="input" id="${id}" name="${id}" type="${type}" value="${escape(value)}" placeholder="${escape(placeholder)}" autocomplete="${autocomplete}"${inputmode ? ` inputmode="${inputmode}"` : ""}${disabled ? " disabled" : ""}${showError ? ' aria-invalid="true"' : ""} aria-describedby="${id}-hint ${id}-error" ${attrs}>`)}<p class="field__hint" id="${id}-hint"${hint ? "" : " hidden"}>${hint}</p><p class="field__error" id="${id}-error" role="alert">${error}</p></div>`;

  /** options: [value, label] pairs. */
  const select = (id, label, options, value, { hideLabel = false, action, attrs = "" } = {}) =>
    `<div class="field"><label class="${hideLabel ? "sr-only" : "field__label"}" for="${id}">${label}</label><select class="input" id="${id}" name="${id}"${attributes(action)} ${attrs}>${options.map(([v, text]) => `<option value="${escape(v)}"${v === value ? " selected" : ""}>${escape(text)}</option>`).join("")}</select></div>`;

  const search = (id, label, value, action) =>
    `<div class="search">${icon("search", true)}<label class="sr-only" for="${id}">${label}</label><input class="input" id="${id}" type="search" placeholder="${escape(label)}" value="${escape(value)}" autocomplete="off"${attributes(action)}></div>`;

  /** options: [value, label, count?]. Runs the action with data-value. */
  const segmented = (label, options, value, action, { wide = false } = {}) =>
    `<div class="segmented${wide ? " segmented--wide" : ""}" role="group" aria-label="${escape(label)}">${options.map(([v, text, count]) => `<button type="button" aria-pressed="${v === value}"${attributes(action, { value: v })}>${text}${count == null ? "" : ` <span class="muted">${count}</span>`}</button>`).join("")}</div>`;

  const checkbox = (id, label, checked, action) =>
    `<label class="check"><input type="checkbox" id="${id}"${checked ? " checked" : ""}${attributes(action)}>${label}</label>`;
  const toggle = (id, label, checked, action, data) =>
    `<label class="switch"><input type="checkbox" role="switch" id="${id}" aria-label="${escape(label)}"${checked ? " checked" : ""}${attributes(action, data)}><i></i></label>`;

  const initials = (name) =>
    name
      .split(" ")
      .map((part) => part[0])
      .join("");
  const avatar = (name, large = false) =>
    `<span class="avatar${large ? " avatar--large" : ""}" aria-hidden="true">${escape(initials(name))}</span>`;

  const status = (day) => `<span class="status status--${day.status}">${day.label}</span>`;

  const meter = (summary, small = false) =>
    `<div class="meter${small ? " meter--small" : ""}${summary.isLow ? " meter--low" : ""}" role="img" aria-label="${summary.left} of ${summary.limit} late minutes left"><i style="--value:${Math.max(0, (summary.left / summary.limit) * 100)}%"></i></div>`;

  /** One working day. now fills the bar up to the current time while the person is still at work. */
  function shiftLine(day, now) {
    const { time } = rules;
    const { start, end } = rules.expected(day.shift, day.leave);
    const share = (minutes) =>
      `${Math.min(100, Math.max(0, ((minutes - start) / (end - start)) * 100))}%`;
    /* A few late minutes still get a part that can be seen. */
    const inAt = day.late ? `max(${share(day.in)}, 10px)` : share(day.in);
    const until = Math.max(day.out ?? now ?? day.in, day.in);
    const bars =
      day.in == null
        ? ""
        : `${day.late ? `<i class="is-late" style="--from:0%;--width:${inAt}"></i>` : ""}<i style="--from:${inAt};--width:max(0px, ${share(until)} - ${inAt})"></i>`;
    const mark = (minutes, at) =>
      minutes == null ? "" : `<span class="shift-line__mark" style="--at:${at}"></span>`;
    const label =
      day.in == null
        ? "Not punched in yet"
        : `Punched in at ${time(day.in)}${day.out == null ? "" : `, punched out at ${time(day.out)}`}`;
    return `<div class="shift-line" role="img" aria-label="Shift ${time(start)} to ${time(end)}. ${label}"><div class="shift-line__track">${bars}</div>${mark(day.in, inAt)}${mark(day.out, share(day.out))}<div class="shift-line__ends"><span>Starts ${time(start)}</span><span>Ends ${time(end)}${end > 1440 ? ", next day" : ""}</span></div></div>`;
  }

  const notice = (title, text = "", { iconName = "circle-alert", late = false, end = "" } = {}) =>
    `<div class="notice${late ? " notice--late" : ""}">${icon(iconName)}<div class="notice__text"><b>${title}</b>${text ? `<p class="muted">${text}</p>` : ""}</div>${end}</div>`;

  /** Why a day became a cut. Give a first name when an admin reads it. */
  const cutReason = (cut, { firstName } = {}) =>
    notice(
      `Half-day salary cut: ${rules.date(cut.iso)}`,
      `${firstName ? escape(firstName) : "You"} reached ${cut.reached} late minutes. The limit is ${cut.limit}. The biggest late day, ${cut.minutes} min, became a half-day cut.${cut.after > cut.limit ? " That was still over the limit, so another day was cut too." : ""} ${cut.used} min now count in ${rules.monthName(rules.monthOf(cut.iso), false)}.`,
    );

  const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

  const empty = (iconName, title, text, action = "") =>
    `<div class="empty">${icon(iconName)}<h2>${title}</h2><p>${text}</p>${action}</div>`;

  /** columns: { key, label, number?, sort? }. sort: { key, direction: "ascending" | "descending" }. */
  const tableHead = (columns, sort, action) =>
    `<thead><tr>${columns
      .map((c) => {
        const active = sort?.key === c.key;
        const iconName = active
          ? sort.direction === "ascending"
            ? "arrow-up"
            : "arrow-down"
          : "chevrons-up-down";
        const inner =
          c.sort === false
            ? c.label
            : `<button type="button"${attributes(action, { key: c.key })}>${c.label}${icon(iconName, true)}</button>`;
        return `<th scope="col"${c.number ? ' class="is-number"' : ""}${active ? ` aria-sort="${sort.direction}"` : ""}>${inner}</th>`;
      })
      .join("")}</tr></thead>`;

  /** Opens a dialog. Phones get a bottom sheet. panel: from the right on wider screens.
      locked: only the sheet's own button closes it, for a code that is shown once. Returns the element. */
  function openSheet({
    title,
    subtitle = "",
    body,
    foot = "",
    panel = false,
    locked = false,
    onClose,
  }) {
    closeSheet();
    const sheet = document.createElement("dialog");
    sheet.className = `sheet${panel ? " sheet--panel" : ""}`;
    sheet.toggleAttribute("data-locked", locked);
    sheet.setAttribute("aria-labelledby", "sheet-title");
    sheet.innerHTML = `<div class="sheet__head"><div><h1 id="sheet-title" tabindex="-1">${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}</div>${locked ? "" : iconButton("x", "Close", { action: "close-sheet" })}</div><div class="sheet__body">${body}</div>${foot ? `<div class="sheet__foot">${foot}</div>` : ""}`;
    if (locked) {
      sheet.addEventListener("cancel", (event) => event.preventDefault());
      sheet.addEventListener(
        "keydown",
        (event) => event.key === "Escape" && event.preventDefault(),
      );
    } else {
      sheet.addEventListener("click", (event) => event.target === sheet && sheet.close());
    }
    sheet.addEventListener("close", () => {
      sheet.remove();
      /* Takes away the history step, unless Back or a new page did that already. */
      if (history.state?.sheet && !document.querySelector("dialog.sheet")) {
        isSteppingBack = true;
        history.back();
      }
      onClose?.();
    });
    document.body.append(sheet);
    sheet.showModal();
    if (!OT.embedded) sheet.querySelector("h1").focus();
    addSheetStep();
    return sheet;
  }
  const closeSheet = () => document.querySelector("dialog.sheet[open]")?.close();

  /* Back closes an open sheet first, as phone users expect. */
  let isSteppingBack = false;
  function addSheetStep() {
    if (!OT.embedded && !isSteppingBack && !history.state?.sheet)
      history.pushState({ sheet: true }, "");
  }
  addEventListener("popstate", () => {
    const sheet = document.querySelector("dialog.sheet[open]");
    if (isSteppingBack) {
      /* The step of the last sheet is gone. A sheet that opened meanwhile gets its own. */
      isSteppingBack = false;
      if (sheet) addSheetStep();
      return;
    }
    if (!sheet || history.state?.sheet) return;
    if (sheet.hasAttribute("data-locked")) addSheetStep();
    else sheet.close();
  });

  /** items: { label, iconName, danger, run }. */
  function openMenu(anchor, items) {
    if (anchor.getAttribute("aria-expanded") === "true") return;
    const menu = document.createElement("div");
    menu.className = "menu";
    menu.popover = "auto";
    menu.setAttribute("role", "menu");
    menu.innerHTML = items
      .map(
        (item) =>
          `<button type="button" role="menuitem"${item.danger ? ' class="is-danger"' : ""}>${icon(item.iconName, true)}${item.label}</button>`,
      )
      .join("");
    const buttons = [...menu.children];
    buttons.forEach((element, index) =>
      element.addEventListener("click", () => {
        menu.hidePopover();
        items[index].run();
      }),
    );
    menu.addEventListener("keydown", (event) => {
      if (event.key === "Tab") return menu.hidePopover();
      const at = buttons.indexOf(document.activeElement);
      const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      buttons.at(next % buttons.length).focus();
    });
    menu.addEventListener("toggle", (event) => {
      anchor.setAttribute("aria-expanded", event.newState === "open");
      if (event.newState === "closed") menu.remove();
    });
    (anchor.closest("dialog") ?? document.body).append(menu);
    menu.showPopover();
    const box = anchor.getBoundingClientRect();
    const fits = box.bottom + menu.offsetHeight + 8 < innerHeight;
    menu.style.top = `${fits ? box.bottom + 4 : box.top - menu.offsetHeight - 4}px`;
    menu.style.left = `${Math.max(8, box.right - menu.offsetWidth)}px`;
    buttons[0].focus();
  }

  /** Reads a message out to people who use a screen reader. */
  const live = document.createElement("div");
  live.className = "sr-only";
  live.setAttribute("role", "status");
  addEventListener("DOMContentLoaded", () => document.body.append(live));
  const announce = (message) => (live.textContent = message);

  /** A short message. undo adds a button, with "Undo" on it unless label says something else. It waits while someone points at it or uses it. */
  let toastTimer;
  function toast(message, undo, label = "Undo") {
    const hide = () => {
      clearTimeout(toastTimer);
      const old = document.querySelector(".toast");
      const hadFocus = old?.contains(document.activeElement);
      old?.remove();
      if (hadFocus) document.getElementById("main")?.focus({ preventScroll: true });
    };
    hide();
    const element = document.createElement("div");
    element.className = "toast";
    element.innerHTML = `${icon("check")}<span>${message}</span>${undo ? button(label, { kind: "text" }) : ""}${iconButton("x", "Close message")}`;
    const buttons = [...element.querySelectorAll("button")];
    buttons.at(-1).addEventListener("click", hide);
    if (undo)
      buttons[0].addEventListener("click", () => {
        hide();
        undo();
        if (label === "Undo") announce("Undone");
      });
    const wait = () => {
      clearTimeout(toastTimer);
      toastTimer = setTimeout(hide, undo ? 20000 : 8000);
    };
    for (const type of ["pointerenter", "focusin"])
      element.addEventListener(type, () => clearTimeout(toastTimer));
    for (const type of ["pointerleave", "focusout"]) element.addEventListener(type, wait);
    document.body.append(element);
    const spoken = element.querySelector("span").textContent.replace(/\.$/, "");
    announce(undo ? `${spoken}. ${label}: Control Z.` : spoken);
    wait();
  }
  /* Undo is far away for the Tab key, so Control Z works too. */
  document.addEventListener("keydown", (event) => {
    const isUndo = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z";
    if (!isUndo || event.target.closest("input, dialog")) return;
    [...document.querySelectorAll(".toast .button")].at(0)?.click();
  });

  OT.ui = {
    picker,
    escape,
    icon,
    brand,
    attributes,
    button,
    iconButton,
    field,
    select,
    search,
    segmented,
    checkbox,
    toggle,
    avatar,
    status,
    meter,
    shiftLine,
    notice,
    cutReason,
    empty,
    tableHead,
    openSheet,
    closeSheet,
    openMenu,
    toast,
    announce,
    plural,
  };
})();
