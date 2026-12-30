/* Admin: the full record of one person. View only. */
(() => {
  const { rules, ui, adminParts: parts } = OT;
  const SORTS = [
    ["date:descending", "Newest first"],
    ["date:ascending", "Oldest first"],
    ["late:descending", "Most late"],
  ];
  const state = {};
  const reset = () =>
    Object.assign(state, {
      period: parts.monthPeriod(),
      lateOnly: false,
      sort: { key: "date", direction: "descending" },
    });
  reset();
  parts.onReset(reset);

  /** Other admin pages open a person here with the period they show. */
  parts.openUser = (id, period = parts.monthPeriod()) => {
    reset();
    state.period = period;
    OT.go(`admin-user-${id}`);
  };

  const values = { date: (day) => day.iso, late: (day) => day.late || null };

  /* The line of totals */
  function totals(person, days, cuts) {
    const { month } = state.period;
    const summary = month && parts.monthOf(person, month);
    const counted = days
      .filter((day) => day.status !== "cut")
      .reduce((sum, day) => sum + day.late, 0);
    const items = [
      [
        "Late minutes used",
        month ? `${summary.used} min <small>of ${summary.limit}</small>` : `${counted} min`,
      ],
      ["Late days", days.filter((day) => day.late).length],
      ["Leave days", rules.countLeave(days)],
      [
        "Half-day cuts",
        cuts.length
          ? `${cuts.length} <small>${cuts.map((cut) => rules.date(cut.iso)).join(", ")}</small>`
          : 0,
      ],
    ];
    if (month) {
      const left = `<span${summary.isLow ? ' class="late-text"' : ""}>${summary.left} min</span>${ui.meter(summary, true)}`;
      items.unshift(["Late minutes left", left]);
    }
    return `<dl class="facts${month ? " facts--month" : ""}" data-live="facts">${items.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
  }

  /* Day-by-day report */
  const isQuiet = (day) => ["off", "holiday"].includes(day.status);
  const reportRow = (day) => `<tr${isQuiet(day) ? ' class="is-quiet"' : ""}>
    <td class="cell-name">${rules.date(day.iso)}</td>
    <td class="is-number">${parts.timeOrNone(day.in)}</td>
    <td class="is-number">${parts.timeOrNone(day.out)}</td>
    <td class="is-number cell-value">${parts.minutesOrNone(day.late)}</td>
    <td class="cell-status">${parts.statusAndEdit(day)}</td>
    <td class="cell-detail">${day.in == null ? "" : parts.punchText(day)}${parts.edited(day)}</td></tr>`;

  function report(days) {
    const shown = days.filter((day) => !state.lateOnly || day.late).reverse();
    const columns = [
      { key: "date", label: "Date" },
      { key: "in", label: "Punch in", number: true, sort: false },
      { key: "out", label: "Punch out", number: true, sort: false },
      { key: "late", label: "Late", number: true },
      { key: "status", label: "Status", sort: false },
    ];
    const table = shown.length
      ? `<table class="table admin-table admin-table--report"><caption class="sr-only">Day by day</caption>${ui.tableHead(columns, state.sort, "admin-user-sort")}<tbody>${parts.sortRows(shown, state.sort, values).map(reportRow).join("")}</tbody></table>`
      : ui.empty(
          "calendar",
          "No days to show",
          state.lateOnly
            ? "There are no late days in this period."
            : "There are no records in this period.",
        );
    return `<section class="card table-card" aria-labelledby="admin-user-report"><div class="toolbar toolbar--report"><h2 id="admin-user-report">Day by day</h2>${ui.checkbox("admin-user-late", "Late days only", state.lateOnly, "admin-user-late")}${parts.sortSelect("admin-user-order", SORTS, state.sort, "admin-user-order")}</div>${table}</section>`;
  }

  /* Small month calendar, with the same marks as the user app */
  const MARKS = {
    ontime: () => ui.icon("check", true),
    late: (day) => `<span class="late-text">${day.late} min</span>`,
    cut: () => '<span class="problem-text">Cut</span>',
    missing: () => '<span class="problem-text">No out</span>',
    "not-in": () => '<span class="problem-text">Not in</span>',
    leave: (day) => (day.leave === "full" ? "Leave" : "½ leave"),
    holiday: () => "Holiday",
    off: () => "Off",
  };
  const KEY = [
    ["ontime", `${ui.icon("check", true)} On time`],
    ["late", '<span class="late-text">4 min</span> Minutes late'],
    ["cut", '<span class="problem-text">Cut</span> Half-day salary cut'],
    ["missing", '<span class="problem-text">No out</span> No punch-out'],
  ];
  function calendar(person, month) {
    const { days } = parts.monthOf(person, month);
    const blanks = rules.WEEK.indexOf(rules.weekday(days[0].iso));
    const cell = (day, index) =>
      `<li${index === 0 ? ` style="grid-column-start:${blanks + 1}"` : ""} class="${day.iso === parts.clock().today ? "is-today" : ""}${day.iso > parts.clock().today ? " is-ahead" : ""}"><span class="sr-only">${rules.date(day.iso)}: ${day.label}${day.edited ? ", edited later" : ""}</span><span aria-hidden="true"><b>${Number(day.iso.slice(8))}</b>${day.edited ? ui.icon("pencil", true) : ""}<small>${MARKS[day.status]?.(day) ?? ""}</small></span></li>`;
    const key = KEY.filter(([status]) => days.some((day) => day.status === status)).map(
      ([, text]) => `<li>${text}</li>`,
    );
    if (days.some((day) => day.edited))
      key.push(`<li>${ui.icon("pencil", true)} Edited later</li>`);
    return `<section class="card side-card"><h2>${rules.monthName(month)}</h2><div class="mini-week" aria-hidden="true">${rules.WEEK.map((name) => `<span>${name[0].toUpperCase()}${name.slice(1)}</span>`).join("")}</div><ol class="mini-month">${days.map(cell).join("")}</ol><ul class="mini-key" aria-label="Key">${key.join("")}</ul></section>`;
  }

  /** The weekly shift that applies at the end of the period, and special dates inside it. */
  function weeklyShift(person) {
    const { from, to } = state.period;
    const { week } =
      person.shifts.filter((version) => version.from <= to).at(-1) ?? person.shifts[0];
    const special = Object.entries(person.special)
      .filter(([iso]) => iso >= from && iso <= to)
      .map(([iso, day]) => ({
        days: rules.date(iso),
        text: day.holiday
          ? ui.escape(day.holiday)
          : `${rules.time(day.start)} to ${rules.time(day.end)}`,
      }));
    return `<section class="card side-card"><h2>Weekly shift</h2><dl class="shift-list">${[...rules.describeWeek(week), ...special].map((group) => `<div><dt>${group.days}</dt><dd>${group.text}</dd></div>`).join("")}</dl></section>`;
  }

  const back = `<a class="back" href="#admin-users">${ui.icon("arrow-left", true)}Users</a>`;
  const notFound = () =>
    `<div class="admin-page">${back}<header class="page-head"><h1>User record</h1></header><div class="card">${ui.empty("user-x", "This person was not found", "The account may have been deleted, or the link is wrong.", '<a class="button button--secondary" href="#admin-users">See all users</a>')}</div></div>`;

  function render(id) {
    const person = parts.findPerson(id);
    if (!person) return notFound();
    const { today } = parts.clock();
    const { from, to, month } = state.period;
    const { days: all, cuts } = rules.range(person, from, to, parts.clock());
    const days = all.filter((day) => day.iso <= today && day.status !== "none");
    return `<div class="admin-page">${back}
      <header class="page-head user-head"><div class="user-title">${ui.avatar(person.name, true)}<div><h1>${ui.escape(person.name)}</h1><p><span>${ui.escape(person.username)}</span>${parts.account(person)}<span class="muted">Joined ${rules.shortDate(person.joined)} ${person.joined.slice(0, 4)}</span></p></div></div>
        <div class="user-actions">${parts.periodSelect("admin-user", state.period, "admin-user-period")}${ui.button("Download Excel", { iconName: "download", action: "admin-user-download", data: { id } })}${parts.periodDates("admin-user", state.period, "admin-user-period")}</div></header>
      ${totals(person, days, cuts)}
      <div class="user-columns" data-live="columns">${report(days)}<div class="user-side">${cuts.map((cut) => ui.cutReason(cut, { firstName: parts.firstName(person) })).join("")}${calendar(person, month ?? rules.monthOf(to))}${weeklyShift(person)}</div></div></div>`;
  }

  OT.views["admin-user"] = { area: "admin", nav: "admin-users", render };

  const change = (values) => {
    Object.assign(state, values);
    OT.render();
  };
  const announceDays = () =>
    parts.announceCount(
      ui.plural(document.querySelectorAll(".admin-table--report tbody tr").length, "day"),
    );
  Object.assign(OT.actions, {
    "admin-open-user": (element) => parts.openUser(element.dataset.id),
    "admin-user-period": (element) =>
      parts.changePeriod(state.period, element, (period, redraw) => {
        state.period = period;
        redraw();
        announceDays();
      }),
    "admin-user-late": (element) => {
      change({ lateOnly: element.checked });
      announceDays();
    },
    "admin-user-sort": (element) =>
      change({ sort: parts.changeSort(state.sort, element.dataset.key, []) }),
    "admin-user-order": (element) => change({ sort: parts.readSort(element) }),
    "admin-user-download": (element) =>
      parts.downloadPerson(parts.findPerson(element.dataset.id), state.period),
  });

  OT.scenes["admin-user"] = {
    title: "One person's record",
    area: "admin",
    size: "desktop",
    open(show) {
      parts.reset();
      show("admin-user-owen-hart");
    },
  };
})();
