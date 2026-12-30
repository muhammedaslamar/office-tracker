/* Admin: one line for each person for a month. */
(() => {
  const { rules, ui, adminParts: parts } = OT;
  const SORTS = [
    ["left:ascending", "Least left"],
    ["lateDays:descending", "Most late days"],
    ["cuts:descending", "Most half-day cuts"],
    ["name:ascending", "Name"],
  ];
  const state = {};
  const reset = () =>
    Object.assign(state, {
      month: parts.thisMonth(),
      query: "",
      sort: { key: "left", direction: "ascending" },
    });
  reset();
  parts.onReset(reset);

  const values = {
    name: (r) => r.person.name,
    used: (r) => r.summary.used,
    left: (r) => r.summary.left,
    lateDays: (r) => r.summary.lateDays,
    leaveDays: (r) => r.summary.leaveDays,
    missing: (r) => r.summary.missing,
    cuts: (r) => r.summary.cuts.length,
  };
  const COLUMNS = [
    { key: "name", label: "Name" },
    { key: "used", label: "Late minutes used", number: true },
    { key: "left", label: "Late minutes left", number: true },
    { key: "lateDays", label: "Late days", number: true },
    { key: "leaveDays", label: "Leave days", number: true },
    { key: "missing", label: "No punch-out", number: true },
    { key: "cuts", label: "Half-day cuts" },
  ];

  const countOrNone = (count) => count || parts.none;
  const cutText = (cuts) =>
    cuts.length
      ? `<span class="status status--cut">${cuts.length}</span> <span class="muted">${cuts.map((cut) => rules.date(cut.iso)).join(", ")}</span>`
      : parts.none;
  const phoneLine = ({ lateDays, used, cuts }) =>
    `${used} min used, ${ui.plural(lateDays, "late day")}${cuts.length ? `, <span class="problem-text">${ui.plural(cuts.length, "half-day cut")}</span>` : ""}`;

  const row = ({ person, summary }) => `<tr data-action="admin-summary-open" data-id="${person.id}">
    <td class="cell-name"><a class="person" href="#admin-user-${person.id}" data-action="admin-summary-open" data-id="${person.id}">${parts.personLabel(person)}${person.active ? "" : '<span class="muted small">Disabled</span>'}</a></td>
    <td class="is-number">${summary.used} <span class="muted">of ${summary.limit}</span></td>
    <td class="is-number cell-status">${parts.leftCell(summary)}</td>
    <td class="is-number">${countOrNone(summary.lateDays)}</td>
    <td class="is-number">${countOrNone(summary.leaveDays)}</td>
    <td class="is-number">${countOrNone(summary.missing)}</td>
    <td>${cutText(summary.cuts)}</td>
    <td class="cell-detail">${phoneLine(summary)}</td></tr>`;

  function totals(rows) {
    const sum = (read) => rows.reduce((total, r) => total + read(r), 0);
    const items = [
      [rows.length, rows.length === 1 ? "person" : "people"],
      [sum(values.used), "late minutes used"],
      [sum(values.lateDays), sum(values.lateDays) === 1 ? "late day" : "late days"],
      [sum(values.leaveDays), sum(values.leaveDays) === 1 ? "leave day" : "leave days"],
      [sum(values.missing), "with no punch-out"],
      [sum(values.cuts), sum(values.cuts) === 1 ? "half-day cut" : "half-day cuts"],
    ];
    return `<ul class="totals" aria-label="Totals">${items.map(([count, label]) => `<li><b>${count}</b> ${label}</li>`).join("")}</ul>`;
  }

  const found = () =>
    parts.people().filter((person) => parts.matches(state.query, person.name, person.username));

  function render() {
    const rows = found()
      .map((person) => ({ person, summary: parts.monthOf(person, state.month) }))
      .sort((a, b) => a.person.name.localeCompare(b.person.name));
    const table = rows.length
      ? `<table class="table admin-table admin-table--summary"><caption class="sr-only">Summary for ${rules.monthName(state.month)}</caption>${ui.tableHead(COLUMNS, state.sort, "admin-summary-sort")}<tbody>${parts.sortRows(rows, state.sort, values).map(row).join("")}</tbody></table>`
      : ui.empty(
          "search",
          "Nobody matches",
          "Try another name.",
          ui.button("Clear search", { action: "admin-summary-clear" }),
        );
    return `<div class="admin-page">
      <header class="page-head"><div class="page-title"><h1>Summary</h1><p>${rules.monthName(state.month)}</p></div>${ui.button("Download Excel", { iconName: "download", action: "admin-summary-download", disabled: !rows.length })}</header>
      <section class="card table-card" aria-label="People">
        <div class="toolbar toolbar--summary">${ui.search("admin-summary-search", "Find a person", state.query, "admin-summary-search")}
          ${parts.monthSelect("admin-summary-month", state.month, "admin-summary-month")}
          ${parts.sortSelect("admin-summary-order", SORTS, state.sort, "admin-summary-order")}
          ${totals(rows)}</div>
        ${table}
      </section></div>`;
  }

  OT.views["admin-summary"] = { area: "admin", nav: "admin-summary", render };

  const change = (values) => {
    Object.assign(state, values);
    OT.render();
  };
  const filter = (values) => {
    change(values);
    parts.announceCount(ui.plural(found().length, "person", "people"));
  };
  Object.assign(OT.actions, {
    "admin-summary-search": (element) => filter({ query: element.value }),
    "admin-summary-clear": () => {
      filter({ query: "" });
      parts.focusOn("admin-summary-search");
    },
    "admin-summary-month": (element) => filter({ month: element.value }),
    "admin-summary-sort": (element) =>
      change({ sort: parts.changeSort(state.sort, element.dataset.key, ["name", "left"]) }),
    "admin-summary-order": (element) => change({ sort: parts.readSort(element) }),
    "admin-summary-open": (element, event) =>
      parts.openFrom(element, event, parts.monthPeriod(state.month)),
    "admin-summary-download": () => parts.downloadToast(`summary ${rules.monthName(state.month)}`),
  });

  OT.scenes["admin-summary"] = {
    title: "Monthly summary",
    area: "admin",
    size: "desktop",
    open(show) {
      parts.reset();
      show("admin-summary");
    },
  };
})();
