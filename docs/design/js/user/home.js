/* Home: today, late minutes left, this week, and the sheet for marking leave. */
(() => {
  const { ui, rules } = OT;
  const tools = OT.userTools;
  const LEAVE_TYPES = [
    ["full", "Full day"],
    ["first", "First half"],
    ["second", "Second half"],
  ];

  const entryOf = (iso) => OT.user.me.entries[iso] ?? {};

  /* Today */
  function todayState(day) {
    const { now } = OT.user.clock;
    const late = day.late
      ? `<span class="late-text">${day.late} min late</span>`
      : '<span class="muted">On time</span>';
    if (["off", "holiday"].includes(day.status))
      return { mark: "off", title: day.label, end: '<span class="muted">No punches needed</span>' };
    if (day.leave === "full") return { mark: "off", title: "On leave today", end: "" };
    if (day.out != null) return { mark: "done", title: "Day finished", end: late };
    if (day.in != null) return { mark: "in", title: "Punched in", end: late };
    const wait = now - rules.expected(day.shift, day.leave).start;
    return wait < 0
      ? {
          mark: "off",
          title: "Shift not started",
          end: `<span class="muted">Starts in ${duration(-wait)}</span>`,
        }
      : {
          mark: "off",
          title: "Not punched in",
          end: `<span class="late-text">Shift started ${wait ? `${duration(wait)} ago` : "now"}</span>`,
        };
  }
  function duration(minutes) {
    const hours = Math.floor(minutes / 60);
    return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(" ");
  }

  /* Focus moves from "Punch in" to "Punch out", and then to the punch-out time. */
  const timeButton = (label, minutes, field) =>
    `<button type="button" class="time"${ui.attributes("home-edit-time", { field, ...(field === "out" && minutes != null && { focus: "punch" }) })}><span><small>${label}</small>${minutes == null ? '<b class="is-empty">Not yet</b>' : `<b>${rules.time(minutes)}</b>`}</span>${minutes == null ? "" : ui.icon("pencil", true)}</button>`;

  function todayCard(day) {
    const state = todayState(day);
    const working = day.shift && day.leave !== "full" && !["off", "holiday"].includes(day.status);
    const punch =
      day.out != null
        ? ""
        : ui.button(day.in == null ? "Punch in" : "Punch out", {
            kind: "primary",
            large: true,
            wide: true,
            action: day.in == null ? "home-punch-in" : "home-punch-out",
            data: { focus: "punch" },
          });
    const half =
      day.leave && day.leave !== "full"
        ? `<p class="muted">${rules.LEAVE_LABELS[day.leave]}. ${leaveEffect(day.leave, day.shift)}</p>`
        : "";
    const line = day.shift ? ui.shiftLine(day, day.in == null ? undefined : OT.user.clock.now) : "";
    const body = working
      ? `${line}${half}<div class="today__act"><div class="times">${timeButton("Punch in", day.in, "in")}${timeButton("Punch out", day.out, "out")}</div>${punch}</div>`
      : day.leave === "full" && day.shift
        ? `<div>${ui.button("Change leave", { action: "home-leave", data: { from: "today" } })}</div>`
        : "";
    return `<section class="card card__body today" aria-label="Today"><div class="row"><h2 class="mark mark--${state.mark}">${state.mark === "done" ? ui.icon("check", true) : ""}${state.title}</h2>${state.end}</div>${body}</section>`;
  }

  /* Late minutes and safe arrival */
  function safeRow(summary) {
    const { me, clock } = OT.user;
    const safe = rules.safeArrival(me, clock);
    if (!safe) return "";
    const isToday = safe.iso === clock.today;
    const name = isToday
      ? "Today"
      : safe.iso === rules.addDays(clock.today, 1)
        ? "Tomorrow"
        : rules.date(safe.iso);
    if (isToday && clock.now > safe.time)
      return `<div class="safe"><p>Safe time today was ${rules.time(safe.time)}<small>Arriving now goes over your limit.</small></p></div>`;
    const sameMonth = rules.monthOf(safe.iso) === summary.month;
    const left = sameMonth ? summary.left : rules.limitOf(me, rules.monthOf(safe.iso));
    const text = left
      ? `This uses all ${left} ${sameMonth ? "minutes left" : `minutes for ${rules.monthName(rules.monthOf(safe.iso), false)}`}.`
      : "You have no late minutes left.";
    return `<div class="safe"><p>${name}, safe to arrive by<small>${text}</small></p><b>${rules.time(safe.time)}</b></div>`;
  }

  function lateCard(summary) {
    const reset = rules.shortDate(`${rules.addMonths(summary.month, 1)}-01`);
    const cuts = summary.cuts.length;
    const used = cuts
      ? `${summary.used} used after ${ui.plural(cuts, "half-day cut")}`
      : `${summary.used} used on ${ui.plural(summary.lateDays, "late day")}`;
    return `<section class="card" aria-labelledby="late-title"><div class="card__body late"><div class="row"><h2 id="late-title">Late minutes left</h2><span class="muted">Resets ${reset}</span></div><p class="late__number"><b>${summary.left}</b> of ${summary.limit} min</p>${ui.meter(summary)}<p class="muted">${summary.used ? used : "None used this month"}</p></div>${safeRow(summary)}</section>`;
  }

  /* This week, and the day that needs a punch */
  function weekCard(summary) {
    const { today } = OT.user.clock;
    const monday = rules.addDays(today, -rules.WEEK.indexOf(rules.weekday(today)));
    const days = rules.daysBetween(monday, rules.addDays(monday, 6)).map((iso) => tools.dayOf(iso));
    const strip = days
      .map((day) => OT.dayEditor.cell(day, { action: "home-open-day", withName: true }))
      .join("");
    const rows = days
      .map((day) => OT.dayTable.row(day, "home-open-day", { isToday: day.iso === today }))
      .join("");
    /* Phones and tablets show the strip. Computers have room for a table with the times. */
    return `<section class="card week" aria-labelledby="week-title"><h2 id="week-title">This week</h2><div class="week__days">${strip}</div><div class="week__table"><table class="table"><caption class="sr-only">Punch times this week</caption>${ui.tableHead(OT.dayTable.columns())}<tbody>${rows}</tbody></table></div>${missingRow(summary)}</section>`;
  }
  function missingRow(summary) {
    const missing = summary.days.filter((day) => day.status === "missing");
    if (!missing.length) return "";
    const [first] = missing;
    const what = first.in == null ? "no punches" : "no punch-out";
    const text =
      missing.length === 1
        ? `${rules.date(first.iso)} has ${what}`
        : `${missing.length} days need a punch time`;
    return `<div class="week__alert">${ui.icon("circle-alert")}<p>${text}</p>${ui.button(missing.length === 1 ? "Add" : "Review", { kind: "text", action: "home-add-missing", data: { iso: first.iso } })}</div>`;
  }

  const cutsBlock = (summary) =>
    summary.cuts.length
      ? `<section class="stack home__cuts" aria-label="Half-day cuts this month">${summary.cuts.map((cut) => ui.cutReason(cut)).join("")}</section>`
      : "";

  /* Phones: a quiet row at the end. Computers: a button beside the date. */
  const leaveButton = ui.button("Mark leave", {
    iconName: "calendar-plus",
    action: "home-leave",
    data: { from: "header" },
  });
  const leaveRow = () =>
    `<div class="card home__leave"><button type="button" class="list-row"${ui.attributes("home-leave", { from: "row" })}>${ui.icon("calendar-plus")}<span class="list-row__main">Mark a leave day</span>${ui.icon("chevron-right", true)}</button></div>`;

  function render() {
    const { clock } = OT.user;
    const summary = tools.month(rules.monthOf(clock.today));
    const today = summary.days.find((day) => day.iso === clock.today);
    return `<div class="user-page user-page--home"><header class="page-head"><h1>${rules.date(clock.today, { long: true })}</h1>${leaveButton}</header><div class="home">${todayCard(today)}${lateCard(summary)}${weekCard(summary)}${cutsBlock(summary)}${leaveRow()}</div></div>`;
  }
  OT.views["app-home"] = { area: "user", nav: "app-home", render };

  /* Mark leave */
  let leave = null;
  const leaveDate = () =>
    ({ today: OT.user.clock.today, tomorrow: rules.addDays(OT.user.clock.today, 1) })[leave.when] ??
    leave.date;

  function leaveEffect(type, shift) {
    const { start, end } = rules.expected(shift, type);
    if (type === "full") return "No punches needed and no late minutes.";
    if (type === "first") return `Your day starts at ${rules.time(start)}.`;
    return `Your day ends at ${rules.time(end)}.`;
  }

  /** What the choice does, or why it cannot be saved. */
  function leaveResult() {
    const iso = leaveDate();
    /* While a year is being typed the date starts with 0. */
    if (!iso || iso < "1000") return { text: "Choose a date." };
    const { me } = OT.user;
    if (iso < me.joined)
      return {
        problem: true,
        text: `You joined on ${rules.shortDate(me.joined)}. Choose a later date.`,
      };
    const day = tools.dayOf(iso);
    const special = me.special[iso];
    if (special?.holiday)
      return {
        problem: true,
        text: `${rules.date(iso)} is already a holiday (${ui.escape(special.holiday)}). You do not need leave.`,
      };
    if (!day.shift)
      return {
        problem: true,
        text: `${rules.date(iso)} is already a week off. You do not need leave.`,
      };
    if (day.leave === leave.type) return { text: `${rules.date(iso)} already has this leave.` };
    const removes =
      leave.type === "full" && day.in != null
        ? ` This removes the punch-in at ${rules.time(day.in)}.`
        : "";
    const replaces = day.leave
      ? ` This replaces ${rules.LEAVE_LABELS[day.leave].toLowerCase()}.`
      : "";
    return {
      ready: true,
      text: `${rules.date(iso)}: ${leaveEffect(leave.type, day.shift)}${removes || replaces}`,
    };
  }

  const leaveForm = () =>
    `${ui.segmented(
      "Day",
      [
        ["today", "Today"],
        ["tomorrow", "Tomorrow"],
        ["date", "Other date"],
      ],
      leave.when,
      "home-leave-when",
      { wide: true },
    )}${leave.when === "date" ? ui.field("leave-date", "Date", { type: "date", value: leave.date, attrs: `min="${OT.user.me.joined}" data-action="home-leave-date"` }) : ""}${ui.segmented("How much of the day", LEAVE_TYPES, leave.type, "home-leave-type", { wide: true })}<p id="leave-effect" class="effect" role="status"></p><div id="leave-foot" class="leave-foot sheet-action"></div>`;
  const leaveFoot = (canSave) =>
    `${entryOf(leaveDate()).leave ? ui.button("Remove leave", { action: "home-leave-remove" }) : ""}${ui.button("Mark leave", { kind: "primary", action: "home-leave-save", large: true, disabled: !canSave })}`;

  function updateLeave({ redraw = true } = {}) {
    const box = document.getElementById("leave-form");
    const focused = document.activeElement?.dataset;
    const key = focused?.action && [focused.action, focused.value];
    if (redraw) box.innerHTML = leaveForm();
    const result = leaveResult();
    const effect = document.getElementById("leave-effect");
    effect.innerHTML = result.text;
    effect.classList.toggle("problem-text", Boolean(result.problem));
    document.getElementById("leave-foot").innerHTML = leaveFoot(result.ready);
    if (redraw && key)
      box.querySelector(`[data-action="${key[0]}"][data-value="${key[1]}"]`)?.focus();
  }

  function openLeave() {
    const { today } = OT.user.clock;
    const day = tools.dayOf(today);
    const useToday = day.shift && day.in == null;
    leave = {
      when: useToday ? "today" : "tomorrow",
      date: "",
      type: (useToday && day.leave) || "full",
    };
    ui.openSheet({ title: "Mark leave", body: '<div id="leave-form" class="stack"></div>' });
    updateLeave();
  }

  /* A double tap on Punch in would land on Punch out, which takes its place. */
  let punchedInAt = -Infinity;
  function punchOut() {
    if (performance.now() - punchedInAt < 2000) return;
    const { me, clock } = OT.user;
    const day = tools.dayOf(clock.today);
    /* The preview jumps to four minutes after the day ends: 6:34 pm. */
    const now = Math.max(clock.now, rules.expected(day.shift, day.leave).end + 4);
    const save = () => {
      clock.now = now;
      me.entries[clock.today].out = now;
    };
    tools.change(`Punched out at ${rules.time(now)}`, save, { isPunch: true });
  }

  Object.assign(OT.actions, {
    "home-punch-in": () => {
      const { today, now } = OT.user.clock;
      const early = rules.expected(tools.dayOf(today).shift, tools.dayOf(today).leave).start - now;
      const note =
        early > 120 ? `, ${Math.floor(early / 60)} h ${early % 60} min before your shift` : "";
      punchedInAt = performance.now();
      tools.change(
        `Punched in at ${rules.time(now)}${note}`,
        (me) => (me.entries[today] = { ...me.entries[today], in: now }),
        { isPunch: true },
      );
    },
    "home-punch-out": punchOut,
    "home-edit-time": (element) => OT.dayEditor.open(OT.user.clock.today, element.dataset.field),
    "home-open-day": (element) => OT.dayEditor.open(element.dataset.iso),
    "home-add-missing": ({ dataset }) =>
      OT.dayEditor.open(dataset.iso, entryOf(dataset.iso).in == null ? "in" : "out"),
    "home-leave": openLeave,
    "home-leave-when": (element) => {
      leave.when = element.dataset.value;
      updateLeave();
      if (leave.when === "date") document.getElementById("leave-date").focus();
    },
    "home-leave-type": (element) => {
      leave.type = element.dataset.value;
      updateLeave();
    },
    "home-leave-date": (element) => {
      leave.date = element.value;
      updateLeave({ redraw: false });
    },
    "home-leave-save": () => {
      const iso = leaveDate();
      const { type } = leave;
      tools.change(`Leave marked for ${rules.date(iso)}`, (me) =>
        tools.setEntry(
          me,
          iso,
          type === "full" ? { leave: type } : { ...me.entries[iso], leave: type },
        ),
      );
    },
    "home-leave-remove": () => {
      const iso = leaveDate();
      tools.change(`Leave removed for ${rules.date(iso)}`, (me) => {
        const entry = { ...me.entries[iso] };
        delete entry.leave;
        tools.setEntry(me, iso, entry);
      });
    },
  });
  OT.leaveEffect = leaveEffect;

  const scene = (name, title, sample, size = "phone", then = () => {}) => {
    OT.scenes[name] = {
      title,
      area: "user",
      size,
      open(show) {
        OT.setSampleDay(sample);
        show("app-home");
        then();
      },
    };
  };
  scene("home-before", "Home, before punch-in", "before");
  scene("home-after", "Home, punched in", "after");
  scene("home-over", "Home, limit crossed", "over");
  scene("mark-leave", "Mark leave", "after", "phone", openLeave);
  scene("home-desktop", "Home", "after", "desktop");
})();
