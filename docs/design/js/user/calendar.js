/* Calendar, and the day editor used by Home, Calendar and Reports (a sheet, or the side panel on computers). */
(() => {
  const { ui, rules } = OT;
  const tools = OT.userTools;
  const wide = matchMedia("(min-width: 1024px)");
  const LEAVE_OPTIONS = [
    ["none", "No leave"],
    ["full", "Full day"],
    ["first", "First half"],
    ["second", "Second half"],
  ];

  /* One day as a small button: number, then a word or a tick. Narrow cells use the short word. */
  function cellWords(day) {
    const half = { first: "First-half leave", second: "Second-half leave" };
    const words = {
      cut: ["Cut", "Half-day cut"],
      missing: day.in == null ? ["No in", "No punches"] : ["No out", "No punch-out"],
      late: [`${day.late} min`, `${day.late} min late`],
      leave: day.leave === "full" ? ["Leave", "Leave"] : ["½ leave", half[day.leave]],
      off: ["Off", "Week off"],
      holiday: ["Holiday", "Holiday"],
      "not-in": ["Not in", "Not punched in"],
    };
    return words[day.status] ?? ["", ""];
  }
  function cell(day, { action, selected = false, withName = false, inTabOrder = true }) {
    const isToday = day.iso === OT.user.clock.today;
    const [short, long] = cellWords(day);
    const word =
      day.status === "ontime"
        ? `${ui.icon("check", true)}<span class="day__long">On time</span>`
        : `<span class="day__short">${short}</span><span class="day__long">${long}</span>`;
    const label = [
      rules.date(day.iso, { long: true }),
      isToday && "today",
      selected && "selected",
      day.label,
      day.status === "cut" && `${day.late} min late`,
      day.edited && "edited later",
    ];
    return `<button type="button" class="day day--${day.status}${selected ? " is-selected" : ""}"${isToday ? ' aria-current="date"' : ""}${inTabOrder ? "" : ' tabindex="-1"'}${ui.attributes(action, { iso: day.iso })}><span class="sr-only">${label.filter(Boolean).join(", ")}</span>${withName ? `<span class="day__name" aria-hidden="true">${rules.date(day.iso).slice(0, 3)}</span>` : ""}<span class="day__number" aria-hidden="true">${Number(day.iso.slice(8))}${day.edited ? `<span class="day__edited">${ui.icon("pencil", true)}</span>` : ""}</span><span class="day__word" aria-hidden="true">${word}</span></button>`;
  }

  /* Day editor. draft holds what is typed, as strings from the inputs. */
  let draft = null;
  const entryOf = (iso) => OT.user.me.entries[iso] ?? {};
  const makeDraft = (iso) => {
    const entry = entryOf(iso);
    return {
      iso,
      source: JSON.stringify(entry),
      in: rules.toInput(entry.in),
      out: rules.toInput(entry.out),
      leave: entry.leave ?? "none",
    };
  };
  const isChanged = () =>
    ["in", "out", "leave"].some((key) => draft[key] !== makeDraft(draft.iso)[key]);

  /** Typed times as minutes after midnight on the work date. Night shifts can pass midnight. */
  function readTimes(shift) {
    const night = shift && shift.end >= 1440;
    let start = rules.fromInput(draft.in);
    let end = rules.fromInput(draft.out);
    if (night && start != null && start < shift.start - 720) start += 1440;
    if (night && start != null && end != null && end <= start) end += 1440;
    return { in: start, out: end };
  }

  function readDraft() {
    const shift = rules.shiftOf(OT.user.me, draft.iso);
    const leave = draft.leave === "none" ? {} : { leave: draft.leave };
    if (draft.leave === "full") return { entry: leave, errors: {} };
    const times = readTimes(shift);
    const errors = {};
    const { today, now } = OT.user.clock;
    const isLater = (minutes) => draft.iso === today && minutes != null && minutes > now;
    if (times.in == null && times.out != null) errors["day-in"] = "Add the punch-in time first.";
    else if (isLater(times.in)) errors["day-in"] = `It is only ${rules.time(now)} now.`;
    if (times.in != null && times.out != null && times.out <= times.in)
      errors["day-out"] = `Must be after ${rules.time(times.in)}.`;
    else if (isLater(times.out)) errors["day-out"] = `It is only ${rules.time(now)} now.`;
    const entry = { ...leave };
    if (times.in != null) entry.in = times.in;
    if (times.out != null) entry.out = times.out;
    return { entry, errors };
  }

  /** The day and its month as they would be after saving. */
  function preview() {
    const { entry, errors } = readDraft();
    const person = structuredClone(OT.user.me);
    if (isChanged() && !Object.keys(errors).length)
      person.entries[draft.iso] = { ...entry, edited: entryOf(draft.iso).edited };
    const summary = tools.month(rules.monthOf(draft.iso), person);
    return {
      day: summary.days.find((day) => day.iso === draft.iso),
      cut: summary.cuts.find((cut) => cut.iso === draft.iso),
      errors,
    };
  }

  const summaryLine = (day) =>
    `<p class="day-summary">${ui.status(day)}${day.status === "cut" ? `<span>, ${day.late} min late</span>` : ""}${day.edited ? `<span class="muted">, edited ${rules.shortDate(day.edited)}</span>` : ""}</p>`;

  /** Days that take no input explain themselves in one line. */
  function closedText(day) {
    const { me, clock } = OT.user;
    const special = me.special[day.iso];
    if (day.iso < me.joined) return `You joined on ${rules.shortDate(me.joined)}.`;
    if (special?.holiday) return `${ui.escape(special.holiday)}. No punches needed.`;
    if (day.iso > clock.today && !day.shift) return "No punches needed.";
    return "";
  }

  const live = (day, cut) =>
    `${summaryLine(day)}${day.shift && day.leave !== "full" ? ui.shiftLine(day, day.iso === OT.user.clock.today && day.in != null ? OT.user.clock.now : undefined) : ""}${cut ? ui.cutReason(cut) : ""}`;

  function notes(day) {
    const next = day.out > 1440 ? "Next day. " : "";
    return {
      in: day.in == null || !day.shift ? "" : day.late ? `${day.late} min late` : "On time",
      out:
        day.out == null || !day.shift
          ? ""
          : next + (day.early ? `Left ${day.early} min early` : "Full time done"),
    };
  }

  function editorHtml() {
    const { day, cut } = preview();
    const closed = closedText(day);
    if (closed) return `${summaryLine(day)}<p>${closed}</p>`;
    const isFuture = day.iso > OT.user.clock.today;
    const note = notes(day);
    const times =
      isFuture || draft.leave === "full"
        ? ""
        : `<div class="day-times">${ui.field("day-in", "Punch in", { type: "time", value: draft.in, hint: note.in || " ", attrs: 'data-action="calendar-day-time" data-key="in"' })}${ui.field("day-out", "Punch out", { type: "time", value: draft.out, hint: note.out || " ", attrs: 'data-action="calendar-day-time" data-key="out"' })}</div>`;
    const removed =
      draft.leave === "full" && entryOf(day.iso).in != null ? " The punch times are removed." : "";
    const effect =
      draft.leave === "none"
        ? ""
        : `<p class="effect">${OT.leaveEffect(draft.leave, day.shift)}${removed}</p>`;
    const leave = day.shift
      ? `<div class="field"><span class="field__label">Leave</span><div class="day-leave">${ui.segmented("Leave", LEAVE_OPTIONS, draft.leave, "calendar-day-leave", { wide: true })}</div>${effect}</div>`
      : "";
    const { in: start, out, leave: saved } = entryOf(day.iso);
    const clear =
      start != null || out != null || saved
        ? ui.button("Clear this day", { kind: "text", action: "calendar-day-clear" })
        : "";
    return `<div id="day-live" class="stack">${live(day, cut)}</div>${times}${leave}<div class="day-foot sheet-action">${ui.button("Save", { kind: "primary", large: !wide.matches, action: "calendar-day-save" })}${clear}</div>`;
  }

  const editorBox = () => document.querySelector("[data-day-editor]");
  function refresh({ redraw = false } = {}) {
    const box = editorBox();
    if (redraw) {
      const value = document.activeElement?.dataset?.value;
      box.innerHTML = editorHtml();
      if (value)
        box.querySelector(`[data-action="calendar-day-leave"][data-value="${value}"]`)?.focus();
    }
    const save = box.querySelector('[data-action="calendar-day-save"]');
    if (!save) return;
    const { day, cut, errors } = preview();
    if (!redraw) document.getElementById("day-live").innerHTML = live(day, cut);
    const note = notes(day);
    for (const key of ["in", "out"]) {
      const hint = document.getElementById(`day-${key}-hint`);
      if (hint) hint.textContent = note[key];
    }
    tools.showErrors(box, errors, { focus: false });
    save.disabled = !isChanged() || Object.keys(errors).length > 0;
  }

  const editorShell = () => `<div class="stack" data-day-editor>${editorHtml()}</div>`;
  function open(iso, field) {
    draft = makeDraft(iso);
    ui.openSheet({
      title: rules.date(iso, { long: true }),
      body: editorShell(),
      onClose: () => {
        if (editorBox()) return;
        offerDraft();
        draft = null;
      },
    });
    refresh();
    if (field) document.getElementById(`day-${field}`)?.focus();
  }
  /** Typed times that were left without saving can be opened again. */
  function offerDraft() {
    if (!draft || !isChanged()) return;
    const old = { ...draft };
    const reopen = () => {
      if (wide.matches && location.hash === "#app-calendar") show(rules.monthOf(old.iso), old.iso);
      else open(old.iso);
      draft = old;
      refresh({ redraw: true });
    };
    ui.toast(`Changes to ${rules.date(old.iso)} were not saved`, reopen, "Edit again");
  }
  OT.dayEditor = { open, cell };

  /* The table of days on Home and in Reports. */
  const columns = ({ dayLabel = "Day", sortable = [] } = {}) =>
    [
      { key: "date", label: dayLabel },
      { key: "in", label: "Punch in", number: true },
      { key: "out", label: "Punch out", number: true },
      { key: "late", label: "Late", number: true },
      { key: "status", label: "Status" },
    ].map((column) => ({ ...column, sort: sortable.includes(column.key) }));

  function tableTime(day, minutes) {
    const needsPunch = !["leave", "holiday", "off", "upcoming"].includes(day.status);
    if (minutes != null)
      return rules.time(minutes) + (minutes >= 1440 ? ' <span class="muted">next day</span>' : "");
    if (day.in == null && !needsPunch) return "";
    return `<span class="muted">${day.iso === OT.user.clock.today ? "Not yet" : "None"}</span>`;
  }
  /** One day. The whole row opens the day, and the button does the same for the keyboard. */
  function row(day, action, { isToday = false } = {}) {
    const isQuiet = ["off", "upcoming"].includes(day.status);
    const status =
      day.status === "upcoming"
        ? '<span class="sr-only">To come</span>'
        : ui.status(day.status === "late" ? { ...day, label: "Late" } : day);
    const edited = day.edited
      ? `<span class="report-edited">Edited ${rules.shortDate(day.edited)}</span>`
      : "";
    const name = `<button type="button" class="report-date"${isToday ? ' aria-current="date"' : ""}${ui.attributes(action, { iso: day.iso, from: "button" })}>${rules.date(day.iso)}</button>${isToday ? '<span class="today-mark">Today</span>' : ""}`;
    return `<tr${isQuiet ? ' class="is-quiet"' : ""}${ui.attributes(action, { iso: day.iso })}><td>${name}</td><td class="is-number">${tableTime(day, day.in)}</td><td class="is-number">${tableTime(day, day.out)}</td><td class="is-number">${day.late ? `${day.late} min` : ""}</td><td>${status}${edited}</td></tr>`;
  }
  OT.dayTable = { columns, row };

  /* Calendar page */
  const view = { month: null, selected: null };
  const currentMonth = () => rules.monthOf(OT.user.clock.today);
  const shownMonth = () => view.month ?? currentMonth();

  function selectedDay(month) {
    if (view.selected && rules.monthOf(view.selected) === month) return view.selected;
    if (month === currentMonth()) return OT.user.clock.today;
    const first = `${month}-01`;
    return first < OT.user.me.joined ? OT.user.me.joined : first;
  }

  /* The key repeats the words that are on screen. Wide cells spell out everything but the edited mark. */
  function keyItems(days) {
    const find = (status) => days.find((day) => day.status === status);
    const problem = (day, text) =>
      day && `<span class="problem-text">${cellWords(day)[0]}</span>${text}`;
    const missing = days.filter((day) => day.status === "missing");
    const late = find("late");
    const items = [
      [find("ontime") && `${ui.icon("check", true)}On time`, true],
      [late && `<span class="late-text">${late.late} min</span>Minutes late`, true],
      [
        problem(
          missing.find((day) => day.in != null),
          "No punch-out",
        ),
        true,
      ],
      [
        problem(
          missing.find((day) => day.in == null),
          "No punches",
        ),
        true,
      ],
      [problem(find("cut"), "Half-day salary cut"), true],
      [days.some((day) => day.edited) && `${ui.icon("pencil", true)}Edited later`, false],
    ];
    return items.filter(([text]) => text);
  }

  function monthLine(summary) {
    if (summary.month > currentMonth()) return "You can mark leave ahead of time.";
    return [
      `${summary.used} of ${summary.limit} late minutes used`,
      ui.plural(summary.leaveDays, "leave day"),
      summary.cuts.length && ui.plural(summary.cuts.length, "half-day cut"),
    ]
      .filter(Boolean)
      .join(", ");
  }

  function grid(summary, selected) {
    const blank = '<span class="day-blank"></span>';
    const before = rules.WEEK.indexOf(rules.weekday(`${summary.month}-01`));
    const after = (7 - ((before + summary.days.length) % 7)) % 7;
    const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      .map((name) => `<span>${name}</span>`)
      .join("");
    /* One stop for the Tab key. Arrow keys move between days. */
    const { today } = OT.user.clock;
    const stop = selected ?? (rules.monthOf(today) === summary.month ? today : summary.days[0].iso);
    const days = summary.days
      .map((day) =>
        cell(day, {
          action: "calendar-open",
          selected: day.iso === selected,
          inTabOrder: day.iso === stop,
        }),
      )
      .join("");
    const key = keyItems(summary.days);
    return `<section class="card calendar__month" aria-label="Days"><div class="calendar__names" aria-hidden="true">${names}</div><div class="calendar__grid">${blank.repeat(before)}${days}${blank.repeat(after)}</div>${key.length ? `<ul class="calendar__key" aria-label="What the marks mean">${key.map(([text, isShort]) => `<li${isShort ? ' class="is-short"' : ""}>${text}</li>`).join("")}</ul>` : ""}</section>`;
  }

  function panel(iso) {
    if (draft?.iso !== iso || draft.source !== JSON.stringify(entryOf(iso))) draft = makeDraft(iso);
    return `<section class="card card__body calendar__panel" aria-labelledby="panel-title"><h2 id="panel-title" tabindex="-1">${rules.date(iso, { long: true })}</h2>${editorShell()}</section>`;
  }

  function render() {
    const month = shownMonth();
    const summary = tools.month(month);
    const joined = rules.monthOf(OT.user.me.joined);
    const isEmpty = month < joined;
    const selected = wide.matches && !isEmpty ? selectedDay(month) : null;
    const today = month === currentMonth() ? "" : ui.button("Today", { action: "calendar-today" });
    const head = `<header class="page-head calendar-head"><h1>${rules.monthName(month)}</h1><div class="calendar__move">${today}${ui.iconButton("chevron-left", "Previous month", { action: "calendar-move", data: { step: -1 } })}${ui.iconButton("chevron-right", "Next month", { action: "calendar-move", data: { step: 1 } })}</div>${isEmpty ? "" : `<p>${monthLine(summary)}</p>`}</header>`;
    const content = isEmpty
      ? `<div class="card">${ui.empty("calendar", `No days in ${rules.monthName(month)}`, `You joined on ${rules.shortDate(OT.user.me.joined)}. Your attendance starts there.`, ui.button(`Go to ${rules.monthName(joined)}`, { action: "calendar-first" }))}</div>`
      : `<div class="calendar">${grid(summary, selected)}${selected ? panel(selected) : ""}</div>`;
    return `<div class="user-page">${head}${content}</div>`;
  }
  OT.views["app-calendar"] = {
    area: "user",
    nav: "app-calendar",
    render,
    after: () => editorBox() && !document.querySelector("dialog.sheet") && refresh(),
  };

  /* Save is off after saving, so focus goes to the panel, or to the day itself. */
  const afterSave = (iso) => ["#panel-title", `button[data-iso="${iso}"]`];

  function show(month, selected = null) {
    Object.assign(view, { month, selected });
    draft = null;
    OT.render();
  }

  Object.assign(OT.actions, {
    "calendar-move": (element) => {
      show(rules.addMonths(shownMonth(), Number(element.dataset.step)));
      ui.announce(rules.monthName(shownMonth()));
    },
    "calendar-today": () => show(null),
    "calendar-first": () => show(rules.monthOf(OT.user.me.joined)),
    "calendar-open": (element) => {
      if (!wide.matches) return open(element.dataset.iso);
      if (draft?.iso !== element.dataset.iso) offerDraft();
      show(shownMonth(), element.dataset.iso);
      document.getElementById("panel-title").focus({ preventScroll: true });
    },
    "calendar-day-time": (element) => {
      draft[element.dataset.key] = element.value;
      refresh();
    },
    "calendar-day-leave": (element) => {
      draft.leave = element.dataset.value;
      refresh({ redraw: true });
    },
    "calendar-day-save": () => {
      const { iso } = draft;
      const { entry } = readDraft();
      draft = null;
      tools.change(`${rules.date(iso)} saved`, (me) => tools.setEntry(me, iso, entry), {
        fallback: afterSave(iso),
      });
    },
    "calendar-day-clear": () => {
      const { iso } = draft;
      draft = null;
      tools.change(`${rules.date(iso)} cleared`, (me) => tools.setEntry(me, iso, {}), {
        short: "Cleared",
        fallback: afterSave(iso),
      });
    },
  });

  document.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    const day = step && event.target.closest(".calendar__grid .day");
    if (!day) return;
    event.preventDefault();
    const next = document.querySelector(
      `.calendar__grid [data-iso="${rules.addDays(day.dataset.iso, step)}"]`,
    );
    if (!next) return;
    for (const cellButton of document.querySelectorAll(
      '.calendar__grid [tabindex="0"], .calendar__grid .day:not([tabindex])',
    ))
      cellButton.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  });
  addEventListener("hashchange", () => {
    if (location.hash !== "#app-calendar") Object.assign(view, { month: null, selected: null });
  });
  wide.addEventListener("change", () => {
    if (location.hash !== "#app-calendar") return;
    ui.closeSheet();
    OT.render();
  });

  const scene = (name, title, size, { month = null, day = null, sheet = false } = {}) => {
    OT.scenes[name] = {
      title,
      area: "user",
      size,
      open(showView) {
        OT.setSampleDay("after");
        Object.assign(view, { month, selected: day });
        draft = null;
        showView("app-calendar");
        if (sheet && !wide.matches) open(day);
      },
    };
  };
  scene("calendar", "Calendar", "phone");
  scene("day-details", "Day details", "phone", { day: "2026-06-12", sheet: true });
  scene("calendar-desktop", "Calendar", "desktop", { day: "2026-06-12" });
})();
