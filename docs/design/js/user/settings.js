/* Settings: working hours, special dates, late limit and account. The shift editor is also used in first setup. */
(() => {
  const { ui, rules } = OT;
  const tools = OT.userTools;
  const WEEK = [
    ["mon", "Monday"],
    ["tue", "Tuesday"],
    ["wed", "Wednesday"],
    ["thu", "Thursday"],
    ["fri", "Friday"],
    ["sat", "Saturday"],
    ["sun", "Sunday"],
  ];
  const today = () => OT.user.clock.today;
  const thisMonth = () => rules.monthOf(today());

  /** Typed start and end as a shift. An end at or before the start is on the next day. */
  function toShift(startText, endText) {
    const start = rules.fromInput(startText);
    const end = rules.fromInput(endText);
    if (start == null || end == null) return { error: "Enter a start and an end time." };
    if (start === end) return { error: "The start and end cannot be the same." };
    return {
      shift: { start, end: end < start ? end + 1440 : end },
      note: end < start ? "Ends next day" : "",
    };
  }

  /* Shift editor. Times are strings from the inputs. */
  let editor = null;
  function resetEditor() {
    const { week } = OT.user.me.shifts.at(-1);
    const first = Object.values(week).find(Boolean);
    const times = (shift) => ({ start: rules.toInput(shift.start), end: rules.toInput(shift.end) });
    const isSame = Object.values(week).every(
      (shift) => !shift || (shift.start === first.start && shift.end === first.end),
    );
    editor = {
      same: isSame,
      all: times(first),
      days: Object.fromEntries(
        WEEK.map(([key]) => [key, { on: Boolean(week[key]), ...times(week[key] ?? first) }]),
      ),
    };
  }

  const timeData = (day, edge) => ui.attributes("settings-shift-time", { day, edge });
  function dayRow([key, name]) {
    const day = editor.days[key];
    const input = (edge, label) =>
      ui.picker(
        "time",
        day[edge],
        `<input class="input" type="time" id="shift-${key}-${edge}" aria-label="${name} ${label}" aria-describedby="shift-note-${key}" value="${day[edge]}"${timeData(key, edge)}>`,
      );
    const times =
      !editor.same && day.on
        ? `<div class="shift-day__times">${input("start", "start")}<span class="muted">to</span>${input("end", "end")}</div>`
        : "";
    return `<li class="shift-day${day.on ? "" : " is-off"}"><span class="shift-day__name">${name}</span>${times}<span class="shift-day__state muted">${day.on ? "" : "Week off"}</span>${ui.toggle(`shift-${key}`, `${name} is a working day`, day.on, "settings-shift-day", { day: key })}<p class="shift-day__note" id="shift-note-${key}"></p></li>`;
  }
  function editorContent() {
    const { all } = editor;
    const attrs = (edge) => timeData("all", edge);
    const times = editor.same
      ? `<div><div class="day-times">${ui.field("shift-start", "Start", { type: "time", value: all.start, attrs: attrs("start") })}${ui.field("shift-end", "End", { type: "time", value: all.end, attrs: attrs("end") })}</div><p class="shift-note" id="shift-note-all"></p></div>`
      : "";
    return `<div class="row"><span class="strong">Same time for all working days</span>${ui.toggle("shift-same", "Same time for all working days", editor.same, "settings-shift-same")}</div>${times}<fieldset><legend class="field__label">Working days</legend><ul class="shift-days">${WEEK.map(dayRow).join("")}</ul><p class="problem-text" id="shift-error" role="alert"></p></fieldset>`;
  }

  /** Writes "Ends next day" or a problem under each pair of times. Returns the first field with a problem. */
  function checkTimes() {
    const keys = editor.same
      ? ["all"]
      : WEEK.map(([key]) => key).filter((key) => editor.days[key].on);
    let firstProblem = null;
    for (const key of keys) {
      const { start, end } = key === "all" ? editor.all : editor.days[key];
      const { error, note = "" } = toShift(start, end);
      const text = document.getElementById(`shift-note-${key}`);
      text.textContent = error ?? note;
      text.classList.toggle("problem-text", Boolean(error));
      if (error) firstProblem ??= key === "all" ? "shift-start" : `shift-${key}-start`;
    }
    return firstProblem;
  }
  function redrawEditor() {
    const { id } = document.activeElement;
    document.getElementById("shift-editor").innerHTML = editorContent();
    checkTimes();
    if (id) document.getElementById(id)?.focus();
  }

  /** The week as typed, or null after showing what is wrong. */
  function readWeek() {
    const problem = checkTimes();
    const hasDay = Object.values(editor.days).some((day) => day.on);
    document.getElementById("shift-error").textContent = hasDay
      ? ""
      : "Turn on at least one working day.";
    if (!hasDay) document.getElementById("shift-mon").focus();
    else if (problem) document.getElementById(problem).focus();
    if (!hasDay || problem) return null;
    const read = (key) => (editor.same ? editor.all : editor.days[key]);
    return Object.fromEntries(
      WEEK.map(([key]) => [
        key,
        editor.days[key].on ? toShift(read(key).start, read(key).end).shift : null,
      ]),
    );
  }

  function readLimit(id) {
    const minutes = Number(document.getElementById(id).value);
    const isGood = Number.isInteger(minutes) && minutes >= 1 && minutes <= 600;
    return isGood ? { minutes } : { error: "Enter a whole number from 1 to 600." };
  }

  /** Adds a version from a date. Older versions stay, so older reports stay the same. */
  const addVersion = (history, version) => [
    ...history.filter((item) => item.from < version.from),
    version,
  ];
  const applyWeek = (person, week) =>
    (person.shifts = addVersion(person.shifts, { from: today(), week }));
  const applyLimit = (person, minutes) =>
    (person.limits = addVersion(person.limits, { from: thisMonth(), minutes }));

  OT.shiftEditor = {
    reset: resetEditor,
    html() {
      if (!editor) resetEditor();
      return `<div id="shift-editor" class="stack">${editorContent()}</div>`;
    },
    read: readWeek,
    readLimit,
    apply: applyWeek,
    applyLimit,
  };

  /* Page */
  function shiftText() {
    const { week } = OT.user.me.shifts.at(-1);
    const off = WEEK.filter(([key]) => !week[key]).map(([, name]) => name.slice(0, 3));
    const work = rules.describeWeek(week).filter((group) => group.text !== "Week off");
    return [
      ...work.map((group) => `${group.days}, ${group.text}`),
      off.length ? `Week off: ${off.join(", ")}` : "No week off",
    ];
  }

  const row = (iconName, label, lines, action) =>
    `<li><button type="button" class="list-row"${ui.attributes(action)}>${ui.icon(iconName)}<span class="list-row__main"><span class="strong">${label}</span>${[
      lines,
    ]
      .flat()
      .map((line) => `<small>${line}</small>`)
      .join("")}</span>${ui.icon("chevron-right", true)}</button></li>`;

  const specialName = (special) => {
    if (special.weekOff) return "Week off";
    if (special.holiday) return `Holiday: ${ui.escape(special.holiday)}`;
    return `${rules.time(special.start)} to ${rules.time(special.end)}${special.end >= 1440 ? ", ends next day" : ""}`;
  };
  function specialList() {
    const dates = Object.entries(OT.user.me.special).sort(([a], [b]) => a.localeCompare(b));
    const rows = dates.map(
      ([iso, special]) =>
        `<li class="list-row special"><span class="list-row__main"><span class="strong">${rules.date(iso)}</span><small>${specialName(special)}</small></span>${ui.iconButton("trash-2", `Remove ${rules.date(iso)}`, { action: "settings-special-remove", data: { iso } })}</li>`,
    );
    return `<ul class="card">${rows.join("") || '<li class="list-row muted">No special dates yet</li>'}<li><button type="button" class="list-row settings-add"${ui.attributes("settings-special")}>${ui.icon("plus")}<span class="list-row__main">Add a date</span></button></li></ul>`;
  }

  const group = (id, title, text, content) =>
    `<section class="settings-group" aria-labelledby="${id}"><div class="settings-group__head"><h2 id="${id}">${title}</h2><p>${text}</p></div>${content}</section>`;

  function render() {
    const { me } = OT.user;
    const limit = rules.limitOf(me, thisMonth());
    const work = `<ul class="card">${row("clock", "Shift", shiftText(), "settings-shift")}${row("chart-no-axes-column", "Monthly late limit", `${limit} minutes`, "settings-limit")}</ul>`;
    const account = `<ul class="card">${row("user-check", "Name and username", [ui.escape(me.name), ui.escape(me.username)], "settings-name")}${row("lock", "Change password", [], "settings-password")}${row("key-round", "New recovery code", "Use it if you forget your password", "settings-code")}<li><button type="button" class="list-row"${ui.attributes("log-out")}>${ui.icon("log-out")}<span class="list-row__main strong">Log out</span></button></li></ul>`;
    return `<div class="user-page"><header class="page-head"><h1>Settings</h1></header><div class="settings">${group("settings-work", "Working hours", "Late minutes are counted from your shift start.", work)}${group("settings-dates", "Holidays and special dates", "Days that differ from your normal week.", specialList())}${group("settings-account", "Account", "Your admin can see your attendance.", account)}</div></div>`;
  }
  OT.views["app-settings"] = { area: "user", nav: "app-settings", render };

  /* Sheets */
  const sheetForm = (action, content, label, { disabled = false } = {}) =>
    `<form class="stack" data-form="${action}" novalidate>${content}${ui.button(label, { kind: "primary", type: "submit", large: true, wide: true, disabled })}</form>`;

  function openShift() {
    resetEditor();
    ui.openSheet({
      title: "Shift",
      subtitle: "Applies from today. Older reports stay the same.",
      body: sheetForm("settings-shift-save", OT.shiftEditor.html(), "Save shift"),
    });
    checkTimes();
  }

  function openLimit() {
    const minutes = rules.limitOf(OT.user.me, thisMonth());
    ui.openSheet({
      title: "Monthly late limit",
      subtitle: `Applies from ${rules.monthName(thisMonth(), false)}. Older reports stay the same.`,
      body: sheetForm(
        "settings-limit-save",
        `${ui.field("limit-minutes", "Late minutes allowed each month", { type: "number", inputmode: "numeric", value: minutes, attrs: `min="1" max="600"${ui.attributes("settings-limit-check")}` })}<p class="effect" id="limit-effect" role="status"></p>`,
        "Save limit",
      ),
    });
    showLimitEffect();
  }
  /** Says what the typed limit does to this month before it is saved. */
  function showLimitEffect() {
    const { minutes } = readLimit("limit-minutes");
    const person = structuredClone(OT.user.me);
    if (minutes) applyLimit(person, minutes);
    const { cuts, left } = tools.month(thisMonth(), person);
    const days = cuts.map((cut) => rules.date(cut.iso)).join(", ");
    document.getElementById("limit-effect").textContent = !minutes
      ? ""
      : `You would have ${left} minutes left this month${cuts.length ? `, with ${cuts.length} half-day ${cuts.length === 1 ? "cut" : "cuts"} (${days})` : ""}.`;
  }

  let special = null;
  function specialForm() {
    const { kind, date, name, start, end } = special;
    const kinds = [
      ["holiday", "Holiday"],
      ["off", "Week off"],
      ["timing", "Other hours"],
    ];
    const extra = {
      holiday: ui.field("special-name", "Holiday name", {
        value: name,
        attrs: 'data-key="name" data-action="settings-special-type"',
      }),
      off: "",
      timing: `<div><div class="day-times">${ui.field("special-start", "Start", { type: "time", value: start, attrs: 'data-key="start" data-action="settings-special-type"' })}${ui.field("special-end", "End", { type: "time", value: end, attrs: 'data-key="end" data-action="settings-special-type"' })}</div><p class="shift-note" id="special-note"></p></div>`,
    };
    return `${ui.segmented("Kind", kinds, kind, "settings-special-kind", { wide: true })}${ui.field("special-date", "Date", { type: "date", value: date, attrs: `min="${OT.user.me.joined}" data-key="date" data-action="settings-special-type"` })}${extra[kind]}<p class="effect" id="special-effect" role="status"></p>`;
  }
  function openSpecial() {
    const shift = Object.values(OT.user.me.shifts.at(-1).week).find(Boolean);
    special = {
      kind: "holiday",
      date: "",
      name: "",
      start: rules.toInput(shift.start),
      end: rules.toInput(shift.end),
    };
    ui.openSheet({
      title: "Add a date",
      body: sheetForm(
        "settings-special-save",
        `<div id="special-form" class="stack">${specialForm()}</div>`,
        "Add date",
      ),
    });
  }
  function updateSpecial() {
    const old = OT.user.me.special[special.date];
    const effects = {
      holiday: "No punches needed on this day.",
      off: "No punches needed on this day.",
      timing: "Late minutes are counted from this start time.",
    };
    document.getElementById("special-effect").textContent = !special.date
      ? ""
      : `${rules.date(special.date)}. ${effects[special.kind]}${old ? " This replaces what is there now." : ""}`;
    const note = document.getElementById("special-note");
    if (!note) return;
    const { error, note: text = "" } = toShift(special.start, special.end);
    note.textContent = error ?? text;
    note.classList.toggle("problem-text", Boolean(error));
  }

  function saveSpecial(form) {
    const { kind, date, name, start, end } = special;
    const errors = {};
    if (!date) errors["special-date"] = "Choose a date.";
    else if (date < OT.user.me.joined)
      errors["special-date"] =
        `You joined on ${rules.shortDate(OT.user.me.joined)}. Choose a later date.`;
    if (kind === "holiday" && !name.trim())
      errors["special-name"] = "Enter the name of the holiday.";
    if (!tools.showErrors(form, errors)) return;
    const timing = toShift(start, end);
    if (kind === "timing" && timing.error) return document.getElementById("special-start").focus();
    const values = {
      holiday: { holiday: name.trim() },
      off: { holiday: "Week off", weekOff: true },
      timing: timing.shift,
    };
    tools.change(`${rules.date(date)} added`, (me) => (me.special[date] = values[kind]));
  }

  function openName() {
    const { me } = OT.user;
    ui.openSheet({
      title: "Name and username",
      body: sheetForm(
        "settings-name-save",
        `${ui.field("account-name", "Name", { value: me.name, autocomplete: "name" })}${ui.field("account-username", "Username", { value: me.username, autocomplete: "username", hint: "You use this to log in.", attrs: 'autocapitalize="none"' })}`,
        "Save",
      ),
    });
  }
  function openPassword() {
    ui.openSheet({
      title: "Change password",
      body: sheetForm(
        "settings-password-save",
        `${tools.passwordField("password-old", "Current password", { autocomplete: "current-password" })}${tools.passwordField("password-new", "New password")}`,
        "Change password",
      ),
    });
  }
  function openCode() {
    ui.openSheet({
      title: "Make a new recovery code?",
      body: `<p>Your old code stops working right away. The new code is shown only once.</p>${ui.button("Make new code", { kind: "primary", large: true, wide: true, action: "settings-code-make" })}`,
    });
  }
  function showCode() {
    ui.openSheet({
      title: "Save your recovery code",
      subtitle: "It is shown only once.",
      body: sheetForm(
        "settings-code-saved",
        `${tools.codeBox(tools.newCode())}<div>${ui.checkbox("code-saved", "I have saved this code", false, "auth-code-check")}</div>`,
        "Done",
        { disabled: true },
      ),
    });
  }

  Object.assign(OT.actions, {
    "settings-shift": openShift,
    "settings-shift-same": (element) => {
      editor.same = element.checked;
      if (!editor.same)
        for (const day of Object.values(editor.days)) Object.assign(day, editor.all);
      redrawEditor();
    },
    "settings-shift-day": (element) => {
      editor.days[element.dataset.day].on = element.checked;
      redrawEditor();
    },
    "settings-shift-time": ({ dataset, value }) => {
      const target = dataset.day === "all" ? editor.all : editor.days[dataset.day];
      target[dataset.edge] = value;
      checkTimes();
    },
    "settings-shift-save": () => {
      const week = readWeek();
      if (week) tools.change("Shift saved, from today", (me) => applyWeek(me, week));
    },
    "settings-limit": openLimit,
    "settings-limit-check": showLimitEffect,
    "settings-limit-save": (form) => {
      const { minutes, error } = readLimit("limit-minutes");
      if (!tools.showErrors(form, error ? { "limit-minutes": error } : {})) return;
      tools.change(`Limit is now ${minutes} minutes a month`, (me) => applyLimit(me, minutes));
    },
    "settings-special": openSpecial,
    "settings-special-kind": (element) => {
      special.kind = element.dataset.value;
      document.getElementById("special-form").innerHTML = specialForm();
      updateSpecial();
      document.querySelector(`#special-form [data-value="${special.kind}"]`).focus();
    },
    "settings-special-type": ({ dataset, value }) => {
      special[dataset.key] = value;
      updateSpecial();
    },
    "settings-special-save": saveSpecial,
    "settings-special-remove": ({ dataset: { iso } }) =>
      tools.change(`${rules.date(iso)} removed`, (me) => delete me.special[iso]),
    "settings-name": openName,
    "settings-name-save": (form) => {
      const values = tools.readForm(form);
      const errors = tools.required(values, { "account-name": "Enter your name." });
      const username = tools.usernameError(values["account-username"]);
      if (username) errors["account-username"] = username;
      if (!tools.showErrors(form, errors)) return;
      tools.change("Name and username saved", (me) =>
        Object.assign(me, {
          name: values["account-name"],
          username: values["account-username"].toLowerCase(),
        }),
      );
    },
    "settings-password": openPassword,
    "settings-password-save": (form) => {
      const values = tools.readForm(form);
      const errors = tools.required(values, {
        "password-old": "Enter your current password.",
        "password-new": "Enter a new password.",
      });
      if (!errors["password-new"] && values["password-new"] === values["password-old"])
        errors["password-new"] = "Choose a password that is different from the current one.";
      if (!tools.showErrors(form, errors)) return;
      ui.closeSheet();
      ui.toast("Password changed");
    },
    "settings-code": openCode,
    "settings-code-make": showCode,
    "settings-code-saved": () => {
      ui.closeSheet();
      ui.toast("New recovery code saved");
    },
  });

  const scene = (name, title, size, then = () => {}) => {
    OT.scenes[name] = {
      title,
      area: "user",
      size,
      open(show) {
        OT.setSampleDay("after");
        show("app-settings");
        then();
      },
    };
  };
  scene("settings", "Settings", "phone");
  scene("shift-editor", "Shift editor", "phone", openShift);
  scene("settings-desktop", "Settings", "desktop");
})();
