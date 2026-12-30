/* Admin: the Today page and the person panel. */
(() => {
  const { rules, ui, adminParts: parts } = OT;
  const {
    people,
    findPerson,
    clock,
    thisMonth,
    monthOf,
    matches,
    shiftText,
    statusWord,
    status,
    personLabel,
    leftCell,
    menuButton,
    menuColumn,
    timeOrNone,
    minutesOrNone,
    sortRows,
    changeSort,
    sortSelect,
    readSort,
    downloadPerson,
  } = parts;

  /* Today */
  const GROUPS = [
    ["all", "Everyone"],
    ["ontime", "On time"],
    ["late", "Late"],
    ["leave", "On leave"],
    ["not-in", "Not punched in"],
    ["not-started", "Not started"],
    ["off", "Day off"],
  ];
  /* People who need a look come first when late minutes tie. */
  const ORDER = ["not-in", "ontime", "not-started", "leave", "off"];
  const SORTS = [
    ["late:descending", "Most late today"],
    ["name:ascending", "Name"],
    ["in:ascending", "First punch in"],
    ["left:ascending", "Least left"],
  ];
  const state = {};
  const resetToday = () =>
    Object.assign(state, {
      group: "all",
      query: "",
      sort: { key: "late", direction: "descending" },
    });
  resetToday();
  parts.onReset(resetToday);

  const groupOf = (day) => {
    if (day.late) return "late";
    if (day.leave && day.in == null) return "leave";
    if (day.in != null) return "ontime";
    return GROUPS.some(([key]) => key === day.status) ? day.status : "off";
  };
  function todayRows() {
    return people()
      .filter((person) => person.active)
      .map((person) => {
        const summary = monthOf(person);
        const day = summary.days.find((d) => d.iso === clock().today);
        return { person, summary, day, group: groupOf(day) };
      })
      .sort(
        (a, b) =>
          ORDER.indexOf(a.group) - ORDER.indexOf(b.group) ||
          a.person.name.localeCompare(b.person.name),
      );
  }
  const values = {
    name: (row) => row.person.name,
    shift: (row) => row.day.shift?.start,
    in: (row) => row.day.in,
    out: (row) => row.day.out,
    late: (row) => row.day.late || null,
    status: (row) => statusWord(row.day),
    left: (row) => row.summary.left,
  };

  function presenceLine(rows) {
    const inside = rows.filter((row) => row.day.in != null).length;
    const missing = rows.filter((row) => row.group === "not-in");
    const names = missing.map(
      ({ person, day }) =>
        `<li><button type="button" class="presence__person" data-action="admin-today-open" data-id="${person.id}"><span class="status status--not-in">${ui.escape(person.name)}</span><span>not in yet, shift began ${rules.time(day.shift.start)}</span>${ui.icon("chevron-right", true)}</button></li>`,
    );
    return `<div class="presence"><p><b>${inside} of ${rows.length}</b> punched in</p>${missing.length ? `<ul>${names.join("")}</ul>` : ""}</div>`;
  }

  function phoneLine({ day }) {
    if (day.status === "not-in") return `Shift began ${rules.time(day.shift.start)}`;
    if (day.status === "not-started") return `Starts ${rules.time(day.shift.start)}`;
    if (day.in == null) return shiftText(day.shift);
    return `In ${rules.time(day.in)}${day.late ? `, ${day.late} min late` : ""}`;
  }
  const todayRow = (row) => {
    const { person, day, summary } = row;
    return `<tr data-action="admin-today-open" data-id="${person.id}">
      <td class="cell-name"><button type="button" class="person" data-action="admin-today-open" data-id="${person.id}">${personLabel(person)}</button></td>
      <td>${shiftText(day.shift)}</td>
      <td class="is-number">${timeOrNone(day.in)}</td>
      <td class="is-number">${timeOrNone(day.out)}</td>
      <td class="is-number">${minutesOrNone(day.late)}</td>
      <td class="cell-status">${status(day)}</td>
      <td class="is-number cell-value">${leftCell(summary)}</td>
      <td class="cell-menu">${menuButton(person, "admin-today-menu")}</td>
      <td class="cell-detail">${phoneLine(row)}</td></tr>`;
  };

  const isShown = (row) =>
    (state.group === "all" || row.group === state.group) &&
    matches(state.query, row.person.name, row.person.username);

  function renderToday() {
    const all = todayRows();
    const count = (key) =>
      key === "all" ? all.length : all.filter((row) => row.group === key).length;
    const groups = GROUPS.filter(([key]) => key !== "off" || count(key)).map(([key, label]) => [
      key,
      label,
      count(key),
    ]);
    const shown = all.filter(isShown);
    const columns = [
      { key: "name", label: "Name" },
      { key: "shift", label: "Shift" },
      { key: "in", label: "Punch in", number: true },
      { key: "out", label: "Punch out", number: true },
      { key: "late", label: "Late today", number: true },
      { key: "status", label: "Status" },
      {
        key: "left",
        label: `<span>Late minutes left<span class="sr-only"> in ${rules.monthName(thisMonth(), false)}</span></span>`,
        number: true,
      },
      menuColumn,
    ];
    const table = shown.length
      ? `<table class="table admin-table admin-table--today"><caption class="sr-only">Everyone's punches today</caption>${ui.tableHead(columns, state.sort, "admin-today-sort")}<tbody>${sortRows(shown, state.sort, values).map(todayRow).join("")}</tbody></table>`
      : ui.empty(
          "search",
          "Nobody matches",
          "Try another name or status.",
          ui.button("Clear filters", { action: "admin-today-clear" }),
        );
    const options = groups.map(([key, label, total]) => [key, `${label} (${total})`]);
    return `<div class="admin-page">
      <header class="page-head"><div class="page-title"><h1>Today</h1><p>${rules.date(clock().today, { long: true, year: true })}</p></div><p class="small">Updated ${rules.time(clock().now)}</p></header>
      ${presenceLine(all)}
      <section class="card table-card" aria-label="People today">
        <div class="toolbar toolbar--today"><div class="wide-only">${ui.segmented("Status", groups, state.group, "admin-today-group")}</div>
          <div class="narrow-only">${ui.select("admin-today-status", "Status", options, state.group, { hideLabel: true, action: "admin-today-group" })}</div>
          ${sortSelect("admin-today-order", SORTS, state.sort, "admin-today-order")}
          ${ui.search("admin-today-search", "Find a person", state.query, "admin-today-search")}</div>
        ${table}
      </section></div>`;
  }

  /* Person panel */
  function lateBars(summary) {
    const late = summary.days.filter((day) => day.late);
    if (!late.length) return '<p class="muted">No late days this month.</p>';
    const most = Math.max(...late.map((day) => day.late));
    return `<ul class="late-bars">${late
      .map(
        (day) =>
          `<li><span>${rules.date(day.iso)}</span><i style="--value:${(day.late / most) * 100}%"></i><span class="is-number">${day.late} min</span>${day.status === "cut" ? '<span class="problem-text small">Half-day cut</span>' : ""}</li>`,
      )
      .join("")}</ul>`;
  }
  function openPanel(id) {
    const person = findPerson(id);
    const summary = monthOf(person);
    const day = summary.days.find((d) => d.iso === clock().today);
    const isWorkDay = day.shift && day.leave !== "full";
    const time = (label, minutes) =>
      `<div class="time"><span><small>${label}</small>${minutes == null ? '<span class="is-empty">Not yet</span>' : `<b>${rules.time(minutes)}</b>`}</span></div>`;
    const today = isWorkDay
      ? `${ui.shiftLine(day, clock().now)}<div class="times">${time("Punch in", day.in)}${time("Punch out", day.out)}</div>`
      : `<p class="muted">Usual shift: ${shiftText(day.shift)}</p>`;
    const nextMonth = `${rules.addMonths(thisMonth(), 1)}-01`;
    ui.openSheet({
      panel: true,
      title: ui.escape(person.name),
      subtitle: rules.date(clock().today, { long: true }),
      body: `<section class="stack"><div class="row"><h2>Today</h2>${ui.status({ ...day, label: day.status === "leave" ? statusWord(day) : day.label })}</div>${today}</section>
        <section class="panel-part"><div class="row"><h2>Late minutes left</h2><p><b class="${summary.isLow ? "late-text" : "strong"}">${summary.left} min</b> <span class="muted">of ${summary.limit}</span></p></div>${ui.meter(summary)}<p class="muted small">${summary.used} min used. Resets ${rules.shortDate(nextMonth)}.</p></section>
        <section class="panel-part"><div class="row"><h2>Late days in ${rules.monthName(thisMonth(), false)}</h2><span class="muted">${summary.lateDays}</span></div>${lateBars(summary)}</section>
        ${summary.cuts.map((cut) => ui.cutReason(cut, { firstName: parts.firstName(person) })).join("")}`,
      foot: ui.button("Open full record", {
        kind: "primary",
        action: "admin-open-user",
        data: { id },
      }),
    });
  }

  /** Changes a filter and says how many people are left. */
  function filter(values) {
    Object.assign(state, values);
    OT.render();
    parts.announceCount(ui.plural(todayRows().filter(isShown).length, "person", "people"));
  }

  OT.views["admin-today"] = { area: "admin", nav: "admin-today", render: renderToday };

  Object.assign(OT.actions, {
    "admin-today-open": (element) => openPanel(element.dataset.id),
    "admin-today-menu": (element) => {
      const person = findPerson(element.dataset.id);
      ui.openMenu(element, [
        {
          label: "Open full record",
          iconName: "file-text",
          run: () => parts.openUser(person.id),
        },
        { label: "Download Excel", iconName: "download", run: () => downloadPerson(person) },
      ]);
    },
    "admin-today-group": (element) => filter({ group: element.dataset.value ?? element.value }),
    "admin-today-sort": (element) => {
      state.sort = changeSort(state.sort, element.dataset.key, [
        "name",
        "shift",
        "in",
        "out",
        "status",
        "left",
      ]);
      OT.render();
    },
    "admin-today-order": (element) => {
      state.sort = readSort(element);
      OT.render();
    },
    "admin-today-search": (element) => filter({ query: element.value }),
    "admin-today-clear": () => {
      filter({ group: "all", query: "" });
      parts.focusOn("admin-today-search");
    },
  });

  const openToday = (show) => {
    parts.reset();
    show("admin-today");
  };
  OT.scenes["admin-today"] = { title: "Today", area: "admin", size: "desktop", open: openToday };
  OT.scenes["admin-today-phone"] = {
    title: "Today on a phone",
    area: "admin",
    size: "phone",
    open: openToday,
  };
  OT.scenes["admin-person-panel"] = {
    title: "Today, one person open",
    area: "admin",
    size: "desktop",
    open(show) {
      openToday(show);
      openPanel("elin-marsh");
    },
  };
})();
