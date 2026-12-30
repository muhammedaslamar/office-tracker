/* Reports: totals, late minutes per day, reasons for cuts, and every day in the period. */
(() => {
  const { ui, rules } = OT;
  const tools = OT.userTools;
  const START = {
    mode: "month",
    month: null,
    from: null,
    to: null,
    lateOnly: false,
    sort: { key: "date", direction: "ascending" },
  };
  const view = structuredClone(START);
  const reset = (changes = {}) => Object.assign(view, structuredClone(START), changes);

  /** The chosen period: its days up to today, totals and cuts. */
  function period() {
    const { today } = OT.user.clock;
    const month = view.month ?? rules.monthOf(today);
    if (view.mode === "month") {
      const all = rules.daysInMonth(month);
      return { month, from: all[0], to: all.at(-1), limit: rules.limitOf(OT.user.me, month) };
    }
    return { from: view.from ?? `${rules.monthOf(today)}-01`, to: view.to ?? today };
  }
  function report({ from, to }) {
    const { me, clock } = OT.user;
    const { days, cuts } = rules.range(me, from, to, clock);
    const isCut = (day) => cuts.some((cut) => cut.iso === day.iso);
    return {
      all: days,
      days: days.filter((day) => day.iso >= me.joined && day.iso <= clock.today),
      cuts,
      used: days.reduce((sum, day) => sum + (isCut(day) ? 0 : day.late), 0),
      lateDays: days.filter((day) => day.late).length,
      leaveDays: rules.countLeave(days),
    };
  }

  /* Choices */
  function monthOptions() {
    const options = [];
    const first = rules.monthOf(OT.user.me.joined);
    for (let key = rules.monthOf(OT.user.clock.today); key >= first; key = rules.addMonths(key, -1))
      options.push([key, rules.monthName(key)]);
    return options;
  }
  /** What is wrong with the custom dates: { fieldId: message }. A half-typed date starts with 0 or is empty. */
  const isWhole = (iso) => Boolean(iso) && iso >= "1000";
  function dateErrors({ month, from, to }) {
    if (month) return {};
    const first = OT.user.me.joined;
    const last = OT.user.clock.today;
    const isOutside = (iso) => iso < first || iso > last;
    const outside = `Choose a date from ${rules.shortDate(first)} to ${rules.shortDate(last)}.`;
    if (!isWhole(from)) return { "report-from": "Enter the full date." };
    if (isOutside(from)) return { "report-from": outside };
    if (!isWhole(to)) return { "report-to": "Enter the full date." };
    if (isOutside(to)) return { "report-to": outside };
    if (from > to) return { "report-to": `Must be on or after ${rules.shortDate(from)}.` };
    return {};
  }

  function controls(chosen) {
    const errors = dateErrors(chosen);
    const dateField = (id, label, key) =>
      ui.field(id, label, {
        type: "date",
        value: chosen[key],
        showError: Boolean(errors[id]),
        error: errors[id] ?? "",
        attrs: `${limits} data-action="reports-date" data-key="${key}"`,
      });
    const limits = `min="${OT.user.me.joined}" max="${OT.user.clock.today}"`;
    const dates =
      view.mode === "month"
        ? ui.select("report-month", "Month", monthOptions(), chosen.month, {
            hideLabel: true,
            action: "reports-month",
          })
        : `<div class="report-dates">${dateField("report-from", "From", "from")}${dateField("report-to", "To", "to")}</div>`;
    return `<div class="report-controls">${ui.segmented(
      "Period",
      [
        ["month", "By month"],
        ["custom", "Custom dates"],
      ],
      view.mode,
      "reports-mode",
      { wide: true },
    )}${dates}</div>`;
  }

  function totals(data, limit) {
    const item = (label, value, note = "") =>
      `<div><dt>${label}</dt><dd>${value}${note ? ` <span class="muted">${note}</span>` : ""}</dd></div>`;
    return `<dl class="card report-totals">${item("Late minutes used", data.used, limit ? `of ${limit}` : "min")}${item("Late days", data.lateDays)}${item("Leave days", data.leaveDays)}${item("Half-day cuts", data.cuts.length)}</dl>`;
  }

  /* Chart: one bar for each day in the period, all on the same scale from zero. */
  function chart(data) {
    const { all } = data;
    const top = Math.max(...all.map((day) => day.late));
    if (!top) return "";
    const gap = Math.ceil(all.length / 20);
    const isPeak = (day, index) =>
      all
        .slice(Math.max(0, index - gap + 1), index + gap)
        .every((other) => other === day || other.late < day.late);
    const step = Math.ceil(all.length / (all.length > 31 ? 4 : 5));
    const bar = (day, index) => {
      const isCut = day.status === "cut";
      const value = !day.late
        ? ""
        : `<span class="chart__bar${isCut ? " is-cut" : ""}" style="--share:${day.late / top}">${isCut || isPeak(day, index) ? `<b>${isCut ? "Cut, " : ""}${day.late}</b>` : ""}</span><span class="chart__tip">${rules.date(day.iso)}: ${day.late} min late${isCut ? ", half-day cut" : ""}</span>`;
      const tick =
        index % step === 0
          ? `<small>${rules.shortDate(day.iso).replace(/^(\d+ \w{3})\w*/, "$1")}</small>`
          : "";
      return `<span class="chart__day">${value}${tick}</span>`;
    };
    const late = all.filter((day) => day.late);
    const label = late
      .map(
        (day) =>
          `${rules.shortDate(day.iso)} ${day.late}${day.status === "cut" ? " (half-day cut)" : ""}`,
      )
      .join(", ");
    return `<section class="card card__body" aria-labelledby="chart-title"><h2 id="chart-title">Late minutes per day</h2><div class="chart" role="img" aria-label="Late minutes: ${label}">${all.map(bar).join("")}</div></section>`;
  }

  /* Days */
  function sorted(days) {
    const sign = view.sort.direction === "ascending" ? 1 : -1;
    return [...days].sort((a, b) => {
      const first = view.sort.key === "late" ? a.late - b.late : a.iso.localeCompare(b.iso);
      return first * sign || a.iso.localeCompare(b.iso);
    });
  }
  const mondayOf = (iso) => rules.addDays(iso, -rules.WEEK.indexOf(rules.weekday(iso)));

  /** Days in a row without a shift become one quiet row. */
  function rowsOf(days) {
    const rows = [];
    for (const day of days) {
      const last = rows.at(-1);
      if (day.status === "off" && last?.off) last.off.push(day);
      else rows.push(day.status === "off" ? { off: [day] } : { day });
    }
    return rows;
  }
  /** Weeks when sorted by date, one flat list when sorted by late minutes. */
  function groups(days) {
    if (view.sort.key === "late")
      return [{ rows: days.filter((day) => day.status !== "off").map((day) => ({ day })) }];
    const weeks = new Map();
    for (const day of days) {
      const key = mondayOf(day.iso);
      weeks.set(key, [...(weeks.get(key) ?? []), day]);
    }
    const { joined } = OT.user.me;
    return [...weeks].map(([monday, list]) => ({
      title: `${rules.shortDate(monday < joined ? joined : monday)} to ${rules.shortDate(rules.addDays(monday, 6))}`,
      late: list.reduce((sum, day) => sum + day.late, 0),
      cut: list.reduce((sum, day) => sum + (day.status === "cut" ? day.late : 0), 0),
      rows: rowsOf(list),
    }));
  }
  const offDates = (days) => {
    const names = days
      .map((day) => rules.date(day.iso))
      .sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)));
    return names.length > 2 ? `${names[0]} to ${names.at(-1)}` : names.join(" and ");
  };
  const clock = (minutes) =>
    minutes == null
      ? '<span class="muted">None</span>'
      : rules.time(minutes) + (minutes >= 1440 ? ' <span class="muted">next day</span>' : "");
  const editedNote = (day) =>
    day.edited ? `<span class="report-edited">Edited ${rules.shortDate(day.edited)}</span>` : "";

  function table(list) {
    const columns = [
      { key: "date", label: "Date" },
      { key: "in", label: "Punch in", number: true, sort: false },
      { key: "out", label: "Punch out", number: true, sort: false },
      { key: "late", label: "Late", number: true },
      { key: "status", label: "Status", sort: false },
    ];
    const works = (day) => !["leave", "holiday"].includes(day.status) || day.in != null;
    const row = ({ day, off }) =>
      off
        ? `<tr class="is-quiet"><td>${offDates(off)}</td><td></td><td></td><td></td><td>${ui.status(off[0])}</td></tr>`
        : `<tr${ui.attributes("reports-open", { iso: day.iso })}><td><button type="button" class="report-date"${ui.attributes("reports-open", { iso: day.iso, from: "button" })}>${rules.date(day.iso)}</button></td><td class="is-number">${works(day) ? clock(day.in) : ""}</td><td class="is-number">${works(day) ? clock(day.out) : ""}</td><td class="is-number">${day.late ? `${day.late} min` : ""}</td><td>${ui.status(day.status === "late" ? { ...day, label: "Late" } : day)}${editedNote(day)}</td></tr>`;
    const body = list
      .map(
        (group) =>
          `<tbody>${group.title ? `<tr class="is-week"><th scope="rowgroup" colspan="5">${group.title}${group.late ? `<span class="muted">, ${group.late} min late${group.cut ? `, ${group.cut} min removed by a cut` : ""}</span>` : ""}</th></tr>` : ""}${group.rows.map(row).join("")}</tbody>`,
      )
      .join("");
    return `<div class="card report-table"><table class="table">${ui.tableHead(columns, view.sort, "reports-sort")}${body}</table></div>`;
  }

  function phoneList(list) {
    const times = (day) => {
      if (day.in == null) return "";
      return day.out == null
        ? `In ${rules.time(day.in)}`
        : `${rules.time(day.in)} to ${rules.time(day.out)}`;
    };
    const extra = (day) =>
      [times(day), day.status === "cut" && `${day.late} min late`, day.edited && "edited"]
        .filter(Boolean)
        .join(", ");
    const row = ({ day, off }) =>
      off
        ? `<li class="list-row is-quiet"><span class="list-row__main">${offDates(off)}</span><span>Week off</span></li>`
        : `<li><button type="button" class="list-row"${ui.attributes("reports-open", { iso: day.iso, from: "list" })}><span class="list-row__main"><b class="strong">${rules.date(day.iso)}</b>${extra(day) ? `<small>${extra(day)}</small>` : ""}</span>${ui.status(day)}</button></li>`;
    return `<div class="report-list">${list.map((group) => `<section>${group.title ? `<h3>${group.title}</h3>` : ""}<ul class="card">${group.rows.map(row).join("")}</ul></section>`).join("")}</div>`;
  }

  function daysBlock(data) {
    const days = sorted(view.lateOnly ? data.days.filter((day) => day.late) : data.days);
    const sortValue = `${view.sort.key} ${view.sort.direction}`;
    const options = [
      ["date ascending", "Oldest first"],
      ["date descending", "Newest first"],
      ["late descending", "Most late first"],
      ["late ascending", "Least late first"],
    ];
    const head = `<div class="report-days"><h2>Days</h2>${ui.checkbox("report-late-only", "Late days only", view.lateOnly, "reports-late-only")}<div class="report-sort">${ui.select("report-sort", "Sort days", options, sortValue, { hideLabel: true, action: "reports-sort-select" })}</div></div>`;
    if (!days.length) {
      const text = view.lateOnly
        ? ui.empty(
            "check",
            "No late days",
            "You were on time on every day in this period.",
            ui.button("Show all days", { action: "reports-show-all" }),
          )
        : ui.empty("file-text", "No days here yet", "Days show up after they happen.");
      return `${head}<div class="card">${text}</div>`;
    }
    const list = groups(days);
    return `${head}${table(list)}${phoneList(list)}`;
  }

  const periodName = (chosen) =>
    chosen.month
      ? rules.monthName(chosen.month)
      : `${rules.shortDate(chosen.from)} to ${rules.shortDate(chosen.to)}`;

  function results(chosen) {
    if (Object.keys(dateErrors(chosen)).length) return "";
    const data = report(chosen);
    const reasons = data.cuts.length
      ? `<section class="report-reasons" aria-label="Reasons for half-day cuts">${data.cuts.map((cut) => ui.cutReason(cut)).join("")}</section>`
      : "";
    return `${totals(data, chosen.limit)}${chart(data)}${reasons}${daysBlock(data)}`;
  }
  const canDownload = (chosen) =>
    !Object.keys(dateErrors(chosen)).length && report(chosen).days.length > 0;

  function render() {
    const chosen = period();
    const download = ui.button("Download Excel", {
      iconName: "download",
      action: "reports-download",
      disabled: !canDownload(chosen),
    });
    return `<div class="user-page"><header class="page-head"><h1>Reports</h1>${download}</header><div class="report">${controls(chosen)}<div id="report-results" class="report">${results(chosen)}</div></div></div>`;
  }
  const announceResults = () => {
    const chosen = period();
    if (Object.keys(dateErrors(chosen)).length) return;
    ui.announce(`${periodName(chosen)}: ${ui.plural(report(chosen).lateDays, "late day")}`);
  };

  /** Redraws only what is under the date fields, so typing a date is never interrupted. */
  function updateResults() {
    const chosen = period();
    document.getElementById("report-results").innerHTML = results(chosen);
    document.querySelector('[data-action="reports-download"]').disabled = !canDownload(chosen);
  }
  /** isDone: the person has left the field, so a half-typed date is now a mistake. */
  function showDateErrors(isDone) {
    const fields = document.querySelector(".report-dates");
    if (!fields) return;
    const chosen = period();
    const errors = isDone || (isWhole(chosen.from) && isWhole(chosen.to)) ? dateErrors(chosen) : {};
    tools.showErrors(fields, errors, { focus: false });
  }
  document.addEventListener("focusout", ({ target }) => {
    if (target.closest?.(".report-dates")) showDateErrors(true);
  });

  OT.views["app-reports"] = { area: "user", nav: "app-reports", render };

  const set = (changes) => {
    Object.assign(view, changes);
    OT.render();
    announceResults();
  };
  function download() {
    const chosen = period();
    const name = chosen.month
      ? rules.monthName(chosen.month).toLowerCase().replace(" ", "-")
      : `${chosen.from}-to-${chosen.to}`;
    ui.toast(`Prototype: office-tracker-${name}.xlsx would download`);
  }

  Object.assign(OT.actions, {
    "reports-mode": (element) => set({ mode: element.dataset.value }),
    "reports-month": (element) => set({ month: element.value }),
    "reports-date": (element) => {
      view[element.dataset.key] = element.value;
      showDateErrors(false);
      updateResults();
      announceResults();
    },
    "reports-late-only": (element) => set({ lateOnly: element.checked }),
    "reports-show-all": () => set({ lateOnly: false }),
    "reports-sort-select": (element) => {
      const [key, direction] = element.value.split(" ");
      set({ sort: { key, direction } });
    },
    "reports-sort": ({ dataset: { key } }) => {
      const flip = { ascending: "descending", descending: "ascending" };
      const direction =
        view.sort.key === key
          ? flip[view.sort.direction]
          : key === "late"
            ? "descending"
            : "ascending";
      set({ sort: { key, direction } });
    },
    "reports-open": (element) => OT.dayEditor.open(element.dataset.iso),
    "reports-download": download,
  });
  addEventListener("hashchange", () => location.hash !== "#app-reports" && reset());

  const scene = (name, title, size, changes) => {
    OT.scenes[name] = {
      title,
      area: "user",
      size,
      open(show) {
        OT.setSampleDay("after");
        reset(changes);
        show("app-reports");
      },
    };
  };
  scene("reports", "Reports", "phone", { month: "2026-05" });
  scene("reports-custom", "Reports, custom dates", "phone", {
    mode: "custom",
    from: "2026-05-11",
    to: "2026-06-12",
  });
  scene("reports-desktop", "Reports", "desktop", { month: "2026-05" });
})();
