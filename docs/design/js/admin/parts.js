/* Admin: parts that every admin page shares. */
(() => {
  const { rules, ui } = OT;
  const startState = structuredClone(OT.admin);
  const resets = [];

  const people = () => OT.admin.people;
  const findPerson = (id) => people().find((person) => person.id === id);
  const clock = () => OT.admin.clock;
  const thisMonth = () => rules.monthOf(clock().today);
  const monthOf = (person, month = thisMonth()) => rules.month(person, month, clock());
  const firstName = (person) => person.name.split(" ")[0];
  const matches = (query, ...texts) =>
    texts.join(" ").toLowerCase().includes(query.trim().toLowerCase());

  /** Every scene starts from the same people and no filters. */
  function reset() {
    Object.assign(OT.admin, structuredClone(startState));
    resets.forEach((run) => run());
  }

  /* Text for one value */
  const none = '<span class="sr-only">None</span>';
  const timeOrNone = (minutes) => (minutes == null ? none : rules.time(minutes));
  const minutesOrNone = (minutes) => (minutes ? `${minutes} min` : none);
  const nextDay = (shift) => (shift.end > 1440 ? ' <span class="muted">next day</span>' : "");
  const shiftText = (shift) =>
    shift ? `${rules.time(shift.start)} to ${rules.time(shift.end)}${nextDay(shift)}` : "Week off";
  const punchText = (day) => {
    if (day.in == null) return "No punches";
    return day.out == null
      ? `In ${rules.time(day.in)}`
      : `${rules.time(day.in)} to ${rules.time(day.out)}`;
  };

  /** The late minutes have their own column, so the status is only a word. */
  const statusWord = (day) => {
    if (day.status === "leave") return day.leave === "full" ? "On leave" : day.label;
    if (day.status !== "late") return day.label;
    return day.leave ? `Late, ${rules.LEAVE_LABELS[day.leave].toLowerCase()}` : "Late";
  };
  const status = (day) => ui.status({ status: day.status, label: statusWord(day) });

  const edited = (day) =>
    day.edited
      ? `<span class="edited">${ui.icon("pencil", true)}Edited ${rules.shortDate(day.edited)}</span>`
      : "";
  const statusAndEdit = (day) => `<div class="status-cell">${status(day)}${edited(day)}</div>`;

  /* Parts of a table */
  const personLabel = (person) => `${ui.avatar(person.name)}<span>${ui.escape(person.name)}</span>`;
  const leftCell = (summary) =>
    `<div class="left-cell">${ui.meter(summary, true)}<span${summary.isLow ? ' class="late-text"' : ""}>${summary.left} min<span class="phone-only"> left</span></span></div>`;
  const menuButton = (person, action) =>
    ui.iconButton("ellipsis", `More for ${person.name}`, {
      action,
      data: { id: person.id },
      menu: true,
    });
  const menuColumn = { key: "menu", label: '<span class="sr-only">More</span>', sort: false };

  /** Puts rows in order. Empty values are always last, and rows that tie keep their given order. */
  function sortRows(rows, sort, values) {
    const read = values[sort.key];
    const sign = sort.direction === "ascending" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const [x, y] = [read(a), read(b)];
      if (x == null || y == null) return (x == null) - (y == null);
      return sign * (typeof x === "string" ? x.localeCompare(y) : x - y);
    });
  }
  /** The first click on a column of words starts at A, and on a column of numbers at the largest. */
  function changeSort(sort, key, wordKeys) {
    const first = wordKeys.includes(key) ? "ascending" : "descending";
    const other = first === "ascending" ? "descending" : "ascending";
    return { key, direction: sort.key === key && sort.direction === first ? other : first };
  }
  /** Phones have no table head, so sorting is a select there. options: ["late:descending", label] pairs. */
  const sortSelect = (id, options, sort, action) => {
    const value = `${sort.key}:${sort.direction}`;
    const known = options.some(([key]) => key === value);
    const shown = known ? options : [[value, "Sorted by column"], ...options];
    return `<div class="phone-only">${ui.select(id, "Sort", shown, value, { hideLabel: true, action })}</div>`;
  };
  const readSort = (element) => {
    const [key, direction] = element.value.split(":");
    return { key, direction };
  };

  /* A period is one month or custom dates */
  const firstDay = () =>
    people().reduce(
      (first, person) => (person.joined < first ? person.joined : first),
      clock().today,
    );
  function months() {
    const list = [];
    for (
      let month = thisMonth();
      month >= rules.monthOf(firstDay());
      month = rules.addMonths(month, -1)
    )
      list.push(month);
    return list;
  }
  const monthPeriod = (month = thisMonth()) => {
    const last = rules.daysInMonth(month).at(-1);
    return { month, from: `${month}-01`, to: last < clock().today ? last : clock().today };
  };
  const periodName = ({ month, from, to }) => {
    if (month) return rules.monthName(month);
    const start = from === to ? "" : `${rules.shortDate(from)} to `;
    return `${start}${rules.shortDate(to)} ${to.slice(0, 4)}`;
  };
  const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const monthSelect = (id, value, action, custom = false) => {
    const options = months().map((month) => [month, rules.monthName(month)]);
    if (custom) options.push(["custom", "Custom dates"]);
    return ui.select(id, "Period", options, value, { hideLabel: true, action });
  };
  const periodSelect = (id, period, action) =>
    monthSelect(`${id}-month`, period.month ?? "custom", action, true);
  function periodDates(id, period, action) {
    if (period.month) return "";
    const attrs = `min="${firstDay()}" max="${clock().today}" data-action="${action}"`;
    const input = (key, label) =>
      ui.field(`${id}-${key}`, label, { type: "date", value: period[key], attrs });
    return `<div class="period-dates">${input("from", "From")}${input("to", "To")}</div>`;
  }

  /* Custom dates. While someone types, each part of a date is a change, so the fields are never drawn again. */
  function showDateError(input, text) {
    input.closest(".field").classList.toggle("field--error", Boolean(text));
    input.toggleAttribute("aria-invalid", Boolean(text));
    if (text) input.setAttribute("aria-invalid", "true");
    const error = document.getElementById(`${input.id}-error`);
    if (error.textContent !== text) error.textContent = text;
    /* Results of other dates must not stay beside a wrong date. */
    const page = input.closest(".admin-page");
    const isWrong = Boolean(page.querySelector(".period-dates .field--error"));
    page.toggleAttribute("data-wrong-dates", isWrong);
    page.querySelector('[data-action$="-download"]').disabled = isWrong;
  }
  function checkDates(input) {
    const [from, to] = input.closest(".period-dates").querySelectorAll("input");
    const isAllowed = (field) => field.value !== "" && field.checkValidity();
    for (const field of [from, to]) if (isAllowed(field)) showDateError(field, "");
    if (!isAllowed(input))
      return { error: `Use ${rules.shortDate(firstDay())} to ${rules.shortDate(clock().today)}` };
    if (!isAllowed(from) || !isAllowed(to)) return {};
    if (from.value > to.value)
      return {
        error:
          input === from
            ? `Must be on or before ${rules.shortDate(to.value)}`
            : `Must be on or after ${rules.shortDate(from.value)}`,
      };
    return { period: { month: null, from: from.value, to: to.value } };
  }
  document.addEventListener("focusout", ({ target }) => {
    if (!target.isConnected || !target.matches(".admin-page .period-dates input")) return;
    const { error } = checkDates(target);
    if (error) showDateError(target, error);
  });
  /** Runs apply(period, redraw) for the month select or a date field. A date field waits for a pause in
      the typing, then updates only the results. */
  let dateTimer;
  function changePeriod(period, element, apply) {
    clearTimeout(dateTimer);
    if (element.matches("select")) {
      const isCustom = element.value === "custom";
      apply(isCustom ? { ...period, month: null } : monthPeriod(element.value), OT.render);
      return;
    }
    dateTimer = setTimeout(() => {
      if (!element.isConnected) return;
      const { period: next, error } = checkDates(element);
      if (error) showDateError(element, error);
      else if (next) apply(next, refresh);
    }, 700);
  }
  /** Draws only the parts marked data-live, so a field in use stays as it is. */
  function refresh() {
    const { hash } = location;
    const key = Object.keys(OT.views)
      .filter((name) => hash === `#${name}` || hash.startsWith(`#${name}-`))
      .sort((a, b) => b.length - a.length)[0];
    const next = document.createElement("div");
    next.innerHTML = OT.views[key].render(hash.slice(key.length + 2));
    for (const old of document.querySelectorAll("[data-live]"))
      old.replaceWith(next.querySelector(`[data-live="${old.dataset.live}"]`));
  }

  /** Reads out a result count, after the typing stops. */
  let countTimer;
  function announceCount(text) {
    clearTimeout(countTimer);
    countTimer = setTimeout(() => ui.announce(text), 400);
  }
  const focusOn = (id) => document.getElementById(id)?.focus();

  /** Opens a person from a row or a link. A link with Control, Command or Shift is left to the browser. */
  function openFrom(element, event, period) {
    if (element.matches("a") && (event.ctrlKey || event.metaKey || event.shiftKey)) return;
    event.preventDefault();
    OT.adminParts.openUser(element.dataset.id, period);
  }

  const downloadToast = (name, detail = "") =>
    ui.toast(`Prototype: ${slug(name)}.xlsx would download${detail ? `, ${detail}` : ""}`);
  const downloadPerson = (person, period = monthPeriod()) =>
    downloadToast(`${person.name} ${periodName(period)}`);

  /** Copies the text of an element. Older rules for local files need the second way. */
  async function copy(element) {
    try {
      await navigator.clipboard.writeText(element.textContent);
    } catch {
      getSelection().selectAllChildren(element);
      document.execCommand("copy");
      getSelection().removeAllRanges();
    }
  }

  OT.adminParts = {
    people,
    findPerson,
    clock,
    thisMonth,
    monthOf,
    firstName,
    matches,
    reset,
    onReset: (run) => resets.push(run),
    none,
    timeOrNone,
    minutesOrNone,
    punchText,
    shiftText,
    statusWord,
    status,
    edited,
    statusAndEdit,
    personLabel,
    leftCell,
    menuButton,
    menuColumn,
    sortRows,
    changeSort,
    sortSelect,
    readSort,
    months,
    monthPeriod,
    periodName,
    monthSelect,
    periodSelect,
    periodDates,
    changePeriod,
    announceCount,
    focusOn,
    openFrom,
    downloadToast,
    downloadPerson,
    copy,
  };
})();
