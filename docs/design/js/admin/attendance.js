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
    ["missing", "Missing punch"],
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
  const state = {};
  const reset = () =>
    Object.assign(state, NO_FILTERS, {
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
  function records() {
    const { from, to } = state.period;
    const { today } = parts.clock();
    return parts.people().flatMap((person) =>
      rules
        .range(person, from, to, parts.clock())
        .days.filter(
          (day) => day.iso <= today && !["none", "off", "holiday", "upcoming"].includes(day.status),
        )
        .filter((day) => person.active || day.iso < today || day.in != null)
        .map((day) => ({ person, day })),
    );
  }
  const filtered = () =>
    records().filter(
      ({ person, day }) =>
        (state.person === "all" || person.id === state.person) &&
        (state.status === "all" || day.status === state.status) &&
        (!state.lateOnly || day.late > 0) &&
        parts.matches(
          state.query,
          person.name,
          person.username,
          rules.date(day.iso, { long: true }),
        ),
    );
  const isFiltered = () =>
    state.person !== "all" || state.status !== "all" || state.lateOnly || state.query.trim() !== "";

  const row = ({ person, day }) => `<tr data-action="admin-attendance-open" data-id="${person.id}">
    <td>${rules.date(day.iso)}</td>
    <td class="cell-name"><a class="person" href="#admin-user-${person.id}" data-action="admin-attendance-open" data-id="${person.id}">${parts.personLabel(person)}</a></td>
    <td class="is-number">${parts.timeOrNone(day.in)}</td>
    <td class="is-number">${parts.timeOrNone(day.out)}</td>
    <td class="is-number cell-value">${parts.minutesOrNone(day.late)}</td>
    <td class="cell-status">${parts.status(day)}</td>
    <td>${day.edited ? rules.shortDate(day.edited) : parts.none}</td>
    <td class="cell-detail">${rules.date(day.iso)}${day.in == null ? "" : `, ${parts.punchText(day).replace("In ", "in ")}`}</td></tr>`;

  function pager(total) {
    const pages = Math.ceil(total / PAGE_SIZE);
    const first = (state.page - 1) * PAGE_SIZE + 1;
    const last = Math.min(total, state.page * PAGE_SIZE);
    const step = (iconName, label, page) =>
      ui.iconButton(iconName, label, {
        action: "admin-attendance-page",
        data: { page },
        disabled: page < 1 || page > pages,
      });
    return `<nav class="pager" aria-label="Pages"><p role="status">${first} to ${last} of ${total}</p><div>${step("chevron-left", "Previous page", state.page - 1)}<span>Page ${state.page} of ${pages}</span>${step("chevron-right", "Next page", state.page + 1)}</div></nav>`;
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
      { key: "edited", label: "Edited on", sort: false },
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
    const clear = ui.button("Clear filters", { kind: "text", action: "admin-attendance-clear" });
    const table = rows.length
      ? `<table class="table admin-table admin-table--attendance"><caption class="sr-only">Attendance records</caption>${ui.tableHead(columns, state.sort, "admin-attendance-sort")}<tbody>${page.map(row).join("")}</tbody></table>${pager(rows.length)}`
      : ui.empty(
          "list",
          "No records match",
          "Try other dates or remove a filter.",
          isFiltered() ? ui.button("Clear filters", { action: "admin-attendance-clear" }) : "",
        );
    return `<div class="admin-page">
      <header class="page-head"><div class="page-title"><h1>Attendance</h1><p>${parts.plural(rows.length, "record")}, ${parts.periodName(state.period)}</p></div>${ui.button("Download Excel", { iconName: "download", action: "admin-attendance-download", disabled: !rows.length })}</header>
      <section class="card table-card" aria-label="Records">
        <div class="toolbar toolbar--attendance">${ui.search("admin-attendance-search", "Search name or date", state.query, "admin-attendance-search")}
          ${parts.periodPicker("admin-attendance", state.period, "admin-attendance-period")}
          ${filter("person", "Person", [["all", "All people"], ...names], state.person)}
          ${filter("status", "Status", STATUSES, state.status)}
          ${parts.sortSelect("admin-attendance-order", SORTS, state.sort, "admin-attendance-order")}
          ${ui.checkbox("admin-attendance-late", "Late days only", state.lateOnly, "admin-attendance-late")}
          ${isFiltered() && rows.length ? clear : ""}</div>
        ${table}
      </section></div>`;
  }

  OT.views["admin-attendance"] = { area: "admin", nav: "admin-attendance", render };

  /** Any change of what is shown goes back to the first page. */
  const change = (values) => {
    Object.assign(state, { page: 1 }, values);
    OT.render();
  };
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
    "admin-attendance-clear": () => change({ ...NO_FILTERS }),
    "admin-attendance-sort": (element) =>
      change({ sort: parts.changeSort(state.sort, element.dataset.key, ["name"]) }),
    "admin-attendance-order": (element) => change({ sort: parts.readSort(element) }),
    "admin-attendance-period": (element) => {
      const period = parts.changePeriod(state.period, element);
      if (period) change({ period });
    },
    "admin-attendance-page": (element) => {
      change({ page: Number(element.dataset.page) });
      document.querySelector(".table-card").scrollIntoView();
    },
    "admin-attendance-open": (element, event) => {
      event.preventDefault();
      parts.openUser(element.dataset.id, state.period);
    },
    "admin-attendance-download": () =>
      parts.downloadToast(fileName(), parts.plural(filtered().length, "record")),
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
})();
