/* Admin: every attendance record, by month or custom dates. View only. */
(() => {
  const { rules, ui, adminParts: parts } = OT;
  const PAGE_SIZE = 25;
  const STATUSES = [
    ["all", "All statuses"],
    ["ontime", "On time"],
    ["late", "Late"],
    ["cut", "Half-day cut"],
    ["leave", "Leave"],
    ["missing", "No punch-out"],
    ["not-in", "Not punched in"],
    ["not-started", "Shift not started"],
  ];
  const SORTS = [
    ["date:descending", "Newest first"],
    ["date:ascending", "Oldest first"],
    ["late:descending", "Most late"],
    ["name:ascending", "Name"],
  ];
  const NO_FILTERS = { person: "all", status: "all", query: "", lateOnly: false, page: 1 };
  const DAYS_OFF = ["none", "off", "holiday", "upcoming"];
  const state = {};
  const reset = () =>
    Object.assign(state, NO_FILTERS, {
      filtersOpen: false,
      period: parts.monthPeriod(),
      sort: { key: "date", direction: "descending" },
    });
  reset();
  parts.onReset(reset);

  const values = {
    date: (r) => r.day.iso,
    name: (r) => r.person.name,
    late: (r) => r.day.late || null,
  };

  /** Working days up to today. Days off are not records, and a disabled person is not expected today. */
  function records({ from, to }) {
    const clock = parts.clock();
    return parts.people().flatMap((person) =>
      rules
        .range(person, from, to, clock)
        .days.filter((day) => day.iso <= clock.today && !DAYS_OFF.includes(day.status))
        .filter((day) => person.active || day.iso < clock.today || day.in != null)
        .map((day) => ({ person, day })),
    );
  }

  /** One word of the search: a day, a year, a date such as 20/05/2026, or part of a name, weekday or month. */
  function matchesWord(word, { person, day }) {
    const [year, month, date] = day.iso.split("-").map(Number);
    if (/^\d+$/.test(word))
      return word.length > 2 ? String(year).startsWith(word) : Number(word) === date;
    if (/^\d+\/[\d/]*$/.test(word)) {
      const [d, m, y] = word.split("/");
      return (
        Number(d) === date &&
        (!m || Number(m) === month) &&
        (!y || [year, year % 100].includes(Number(y)))
      );
    }
    return parts.matches(word, person.name, person.username, rules.date(day.iso, { long: true }));
  }
  function filtered(period = state.period) {
    const words = state.query
      .toLowerCase()
      .split(/[\s,]+/)
      .filter(Boolean);
    const hasStatus = (day) =>
      state.status === "all" ||
      (state.status === "late" ? day.late > 0 : day.status === state.status);
    return records(period).filter(
      (record) =>
        (state.person === "all" || record.person.id === state.person) &&
        hasStatus(record.day) &&
        (!state.lateOnly || record.day.late > 0) &&
        words.every((word) => matchesWord(word, record)),
    );
  }
  const filterCount = () =>
    [state.person !== "all", state.status !== "all", state.lateOnly].filter(Boolean).length;
  const isFiltered = () => filterCount() > 0 || state.query.trim() !== "";

  const row = ({ person, day }) => `<tr data-action="admin-attendance-open" data-id="${person.id}">
    <td>${rules.date(day.iso)}</td>
    <td class="cell-name"><a class="person" href="#admin-user-${person.id}" data-action="admin-attendance-open" data-id="${person.id}">${parts.personLabel(person)}</a></td>
    <td class="is-number">${parts.timeOrNone(day.in)}</td>
    <td class="is-number">${parts.timeOrNone(day.out)}</td>
    <td class="is-number cell-value">${parts.minutesOrNone(day.late)}</td>
    <td class="cell-status">${parts.statusAndEdit(day)}</td>
    <td class="cell-detail">${rules.date(day.iso)}${day.in == null ? "" : `, ${parts.punchText(day).replace("In ", "in ")}`}${parts.edited(day)}</td></tr>`;

  const filterButton = () =>
    `<button type="button" class="button button--secondary filters-button" data-action="admin-attendance-toggle" aria-expanded="${state.filtersOpen}" aria-controls="admin-attendance-filters">Filters${filterCount() ? ` (${filterCount()})` : ""}</button>`;

  function pageText(total) {
    const first = (state.page - 1) * PAGE_SIZE + 1;
    return `${first} to ${Math.min(total, state.page * PAGE_SIZE)} of ${total}`;
  }
  function pager(total) {
    const pages = Math.ceil(total / PAGE_SIZE);
    const step = (iconName, label, page) =>
      ui.iconButton(iconName, label, {
        action: "admin-attendance-page",
        data: { page },
        disabled: page < 1 || page > pages,
      });
    return `<nav class="pager" aria-label="Pages"><p>${pageText(total)}</p><div>${step("chevron-left", "Previous page", state.page - 1)}<span>Page ${state.page} of ${pages}</span>${step("chevron-right", "Next page", state.page + 1)}</div></nav>`;
  }

  /** Nothing found: another month may have it. */
  function noRecords() {
    const countIn = (month) => filtered(parts.monthPeriod(month)).length;
    const other = parts.months().find((month) => month !== state.period.month && countIn(month));
    const name = parts.periodName(state.period);
    const show = other
      ? ui.button(`Show ${rules.monthName(other)}`, {
          action: "admin-attendance-show-month",
          data: { month: other },
        })
      : "";
    const clear = isFiltered()
      ? ui.button("Clear filters", { action: "admin-attendance-clear" })
      : "";
    const text = other
      ? `${rules.monthName(other)} has ${ui.plural(countIn(other), "record")}.`
      : "Choose another month or remove a filter.";
    return ui.empty(
      "list",
      `No records ${state.period.month ? "in" : "from"} ${name}`,
      text,
      `<div class="empty-actions">${show}${clear}</div>`,
    );
  }

  function render() {
    const rows = filtered();
    const start = (state.page - 1) * PAGE_SIZE;
    const page = parts
      .sortRows(
        rows.sort(
          (a, b) =>
            b.day.iso.localeCompare(a.day.iso) || a.person.name.localeCompare(b.person.name),
        ),
        state.sort,
        values,
      )
      .slice(start, start + PAGE_SIZE);
    const columns = [
      { key: "date", label: "Date" },
      { key: "name", label: "Name" },
      { key: "in", label: "Punch in", number: true, sort: false },
      { key: "out", label: "Punch out", number: true, sort: false },
      { key: "late", label: "Late", number: true },
      { key: "status", label: "Status", sort: false },
    ];
    const names = parts
      .people()
      .map((person) => [person.id, person.name])
      .sort((a, b) => a[1].localeCompare(b[1]));
    const filter = (id, label, options, value) =>
      ui.select(`admin-attendance-${id}`, label, options, value, {
        hideLabel: true,
        action: "admin-attendance-filter",
        attrs: `data-key="${id}"`,
      });
    const table = rows.length
      ? `<table class="table admin-table admin-table--attendance"><caption class="sr-only">Attendance records</caption>${ui.tableHead(columns, state.sort, "admin-attendance-sort")}<tbody>${page.map(row).join("")}</tbody></table>${pager(rows.length)}`
      : noRecords();
    return `<div class="admin-page">
      <header class="page-head" data-live="head"><div class="page-title"><h1>Attendance</h1><p>${ui.plural(rows.length, "record")}, ${parts.periodName(state.period)}</p>${isFiltered() && rows.length ? ui.button("Clear filters", { kind: "text", action: "admin-attendance-clear" }) : ""}</div>${ui.button("Download Excel", { iconName: "download", action: "admin-attendance-download", disabled: !rows.length })}</header>
      <section class="card table-card" aria-label="Records">
        <div class="toolbar toolbar--attendance">${ui.search("admin-attendance-search", "Name or date", state.query, "admin-attendance-search")}
          ${parts.periodSelect("admin-attendance", state.period, "admin-attendance-period")}
          ${filterButton()}
          <div class="filters${state.filtersOpen ? " is-open" : ""}" id="admin-attendance-filters">
            ${filter("person", "Person", [["all", "All people"], ...names], state.person)}
            ${filter("status", "Status", STATUSES, state.status)}
            ${parts.sortSelect("admin-attendance-order", SORTS, state.sort, "admin-attendance-order")}
            ${ui.checkbox("admin-attendance-late", "Late days only", state.lateOnly, "admin-attendance-late")}</div>
          ${parts.periodDates("admin-attendance", state.period, "admin-attendance-period")}</div>
        <div data-live="results">${table}</div>
      </section></div>`;
  }

  OT.views["admin-attendance"] = { area: "admin", nav: "admin-attendance", render };

  /** Any change of what is shown goes back to the first page. */
  const change = (values, redraw = OT.render) => {
    Object.assign(state, { page: 1 }, values);
    redraw();
    parts.announceCount(ui.plural(filtered().length, "record"));
  };
  function turnPage(page, isPointer) {
    state.page = page;
    OT.render();
    /* At the first or last page the arrow just used is off, so focus goes to the other one. */
    if (!document.activeElement.closest(".pager"))
      document.querySelector(".pager button:not(:disabled)").focus({ preventScroll: true });
    if (isPointer) document.querySelector(".table-card").scrollIntoView();
    parts.announceCount(pageText(filtered().length));
  }
  function fileName() {
    const person = state.person === "all" ? "" : ` ${parts.findPerson(state.person)?.name}`;
    const status =
      state.status === "all" ? "" : ` ${STATUSES.find(([key]) => key === state.status)[1]}`;
    const search = state.query.trim() ? " search" : "";
    return `attendance${person} ${parts.periodName(state.period)}${status}${state.lateOnly ? " late days" : ""}${search}`;
  }

  Object.assign(OT.actions, {
    "admin-attendance-filter": (element) => change({ [element.dataset.key]: element.value }),
    "admin-attendance-search": (element) => change({ query: element.value }),
    "admin-attendance-late": (element) => change({ lateOnly: element.checked }),
    "admin-attendance-clear": () => {
      change({ ...NO_FILTERS });
      parts.focusOn("admin-attendance-search");
    },
    "admin-attendance-toggle": () => {
      state.filtersOpen = !state.filtersOpen;
      OT.render();
    },
    "admin-attendance-show-month": (element) => {
      change({ period: parts.monthPeriod(element.dataset.month) });
      parts.focusOn("admin-attendance-month");
    },
    "admin-attendance-sort": (element) =>
      change({ sort: parts.changeSort(state.sort, element.dataset.key, ["name"]) }),
    "admin-attendance-order": (element) => change({ sort: parts.readSort(element) }),
    "admin-attendance-period": (element) =>
      parts.changePeriod(state.period, element, (period, redraw) => change({ period }, redraw)),
    "admin-attendance-page": (element, event) =>
      turnPage(Number(element.dataset.page), event.detail > 0),
    "admin-attendance-open": (element, event) => parts.openFrom(element, event, state.period),
    "admin-attendance-download": () =>
      parts.downloadToast(fileName(), ui.plural(filtered().length, "record")),
  });

  OT.scenes["admin-attendance"] = {
    title: "Attendance",
    area: "admin",
    size: "desktop",
    open(show) {
      parts.reset();
      show("admin-attendance");
    },
  };
  OT.scenes["admin-attendance-custom"] = {
    title: "Attendance, custom dates",
    area: "admin",
    size: "desktop",
    open(show) {
      parts.reset();
      state.period = { month: null, from: "2026-05-25", to: "2026-06-12" };
      show("admin-attendance");
    },
  };
})();
