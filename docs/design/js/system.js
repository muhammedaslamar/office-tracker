/* "Design system": the tokens and parts, drawn with the real CSS and the real component functions. */
(() => {
  const { ui, rules } = OT;

  const COLOURS = {
    Surfaces: [
      ["canvas", "Page background"],
      ["surface", "Cards, tables, sheets"],
      ["surface-sunken", "Table headers"],
      ["surface-hover", "Hover"],
      ["surface-inverse", "Short messages"],
    ],
    Text: [
      ["text", "Main text"],
      ["text-2", "Supporting text"],
      ["text-3", "Labels and hints"],
    ],
    Lines: [
      ["line", "Borders and dividers"],
      ["line-field", "Edge of a form field"],
      ["track", "Empty part of a bar"],
    ],
    Brand: [
      ["brand", "Main action, selection, progress"],
      ["brand-hover", "Hover"],
      ["brand-press", "Pressed"],
      ["brand-soft", "Selected area"],
    ],
    Status: [
      ["ok", "On time"],
      ["late", "Late, or few minutes left"],
      ["problem", "Needs action, half-day cut"],
      ["idle", "Nothing to do"],
    ],
  };
  const TYPE = [
    ["48", "semibold", "62", "The one large number on Home"],
    ["24", "semibold", "Monthly summary", "Page title on a computer"],
    ["20", "semibold", "Friday 12 June", "Page title on a phone, sheet title"],
    ["16", "semibold", "9:41 am", "Times and large buttons"],
    ["15", "semibold", "This week", "Section title"],
    ["14", "regular", "Tomorrow, safe to arrive by 10:32 am", "Body text"],
    ["13", "regular", "9:30 am to 6:30 pm", "Admin tables, hints"],
    ["12", "medium", "Punch in", "Labels, column headers"],
  ];
  const STATUSES = [
    ["ontime", "On time"],
    ["late", "11 min late"],
    ["leave", "Leave"],
    ["holiday", "Holiday"],
    ["off", "Week off"],
    ["not-started", "Shift not started"],
    ["not-in", "Not punched in"],
    ["missing", "No punch-out"],
    ["cut", "Half-day cut"],
  ];

  const part = (title, rule, content) =>
    `<section class="part"><div class="part__text"><h2>${title}</h2><p>${rule}</p></div><div class="part__demo">${content}</div></section>`;
  const labelled = (label, content) => `<div class="sample"><span>${label}</span>${content}</div>`;

  const colours = () =>
    Object.entries(COLOURS)
      .map(
        ([group, tokens]) =>
          `<h3>${group}</h3><ul class="swatches">${tokens.map(([token, use]) => `<li><i style="background:var(--${token})"></i><div><b>${use}</b><code>--${token}</code></div></li>`).join("")}</ul>`,
      )
      .join("");
  const type = () =>
    `<ul class="type">${TYPE.map(([size, weight, text, use]) => `<li><span style="font-size:var(--text-${size});font-weight:var(--${weight})">${text}</span><small>${use}, ${size} px</small></li>`).join("")}</ul>`;
  const spacing = () =>
    `<ul class="spaces">${[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => `<li><i style="width:var(--space-${n})"></i>${n * 4}</li>`).join("")}</ul>
     <div class="samples">${labelled("6 px, inside controls", '<i class="corner" style="border-radius:var(--radius-small)"></i>')}${labelled("8 px, controls", '<i class="corner" style="border-radius:var(--radius)"></i>')}${labelled("12 px, cards and sheets", '<i class="corner" style="border-radius:var(--radius-large)"></i>')}${labelled("Shadow, only on things that float", '<i class="corner" style="border-radius:var(--radius);box-shadow:var(--shadow-float)"></i>')}</div>`;

  const states = (kind, label) =>
    `<div class="samples">${labelled("Default", ui.button(label, { kind }))}${labelled("Hover", `<span class="show-hover">${ui.button(label, { kind })}</span>`)}${labelled("Pressed", `<span class="show-press">${ui.button(label, { kind })}</span>`)}${labelled("Focus", `<span class="show-focus">${ui.button(label, { kind })}</span>`)}${labelled("Disabled", ui.button(label, { kind, disabled: true }))}${labelled("Loading", ui.button("Saving", { kind, busy: true }))}</div>`;

  function days() {
    const person = OT.admin.people[0];
    const day = (iso) => rules.dayOf(person, iso, OT.admin.clock);
    return `<div class="demo-narrow">${ui.shiftLine(day("2026-06-17"), OT.admin.clock.now)}${ui.shiftLine(day("2026-06-12"))}</div>`;
  }
  function meters() {
    const row = (person) => {
      const summary = rules.month(person, "2026-06", OT.admin.clock);
      return `<div class="demo-narrow">${labelled(`${summary.left} of ${summary.limit} min left`, ui.meter(summary))}</div>`;
    };
    return row(OT.admin.people[0]) + row(OT.admin.people[1]);
  }
  const table = () =>
    `<div class="card table-wrap"><table class="table">${ui.tableHead(
      [
        { key: "name", label: "Name" },
        { key: "in", label: "Punch in" },
        { key: "late", label: "Late today", number: true },
        { key: "status", label: "Status" },
      ],
      { key: "late", direction: "descending" },
      "system-none",
    )}<tbody>${OT.admin.people
      .slice(1, 4)
      .map((person) => {
        const day = rules.dayOf(person, OT.admin.clock.today, OT.admin.clock);
        return `<tr><td><span class="person">${ui.avatar(person.name)}${person.name}</span></td><td>${rules.time(day.in)}</td><td class="is-number">${day.late ? `${day.late} min` : "0 min"}</td><td>${ui.status(day)}</td></tr>`;
      })
      .join("")}</tbody></table></div>`;

  Object.assign(OT.actions, {
    "system-none": () => {},
    "system-sheet": () =>
      ui.openSheet({
        title: "Friday 12 June",
        subtitle: "25 min late",
        body: "<p>A sheet rises from the bottom on a phone and opens in the centre on a computer.</p>",
        foot: ui.button("Close", { action: "close-sheet" }),
      }),
    "system-toast": () => ui.toast("Punched in at 9:41 am", () => ui.toast("Punch-in removed")),
    "system-menu": (element) =>
      ui.openMenu(element, [
        {
          label: "Reset password",
          iconName: "key-round",
          run: () => ui.toast("You chose Reset password"),
        },
        {
          label: "Delete user",
          iconName: "trash-2",
          danger: true,
          run: () => ui.toast("You chose Delete user"),
        },
      ]),
  });

  OT.views["design-system"] = {
    area: "system",
    render:
      () => `<div class="gallery gallery--system"><header><h1>Design system</h1><p>Every screen is built from these parts. Colours are named by their job, so a dark theme can be added later.</p></header>
      ${part("Colour", "One brand colour, for the main action, selection and progress. Status colours stay small and always come with a word.", colours())}
      ${part("Type", "Geist in three weights, with equal-width numbers so times line up.", type())}
      ${part("Space, corners and shadow", "Everything sits on a 4 px grid. Borders separate things that stay still. Shadows are for things that float.", spacing())}
      ${part("Buttons", "One primary button on each screen. Touch height is 44 px, and 52 px for the punch button.", `<h3>Primary</h3>${states("primary", "Save changes")}<h3>Secondary</h3>${states("secondary", "Download Excel")}<h3>Danger, only in a confirmation</h3>${states("danger", "Delete user")}<h3>Text and icon</h3><div class="samples">${labelled("Text", ui.button("Add punch-out", { kind: "text" }))}${labelled("Icon", ui.iconButton("ellipsis", "More"))}${labelled("Punch", ui.button("Punch in", { kind: "primary", large: true }))}</div>`)}
      ${part(
        "Fields",
        "The label is always visible. An error says what is wrong and what to do.",
        `<div class="fields">${ui.field("ds-user", "Username", { value: "nila.varma", hint: "You use this to log in." })}${ui.field("ds-code", "Invite code", { value: "OLD-CODE", error: "This code does not work. Ask your admin for the new one.", showError: true })}${ui.field("ds-off", "Joined", { value: "1 May 2026", disabled: true })}${ui.select(
          "ds-sort",
          "Sort by",
          [
            ["date", "Newest first"],
            ["late", "Most late first"],
          ],
          "date",
        )}${ui.field("ds-time", "Punch in", { type: "time", value: "09:41" })}<div class="field"><span class="field__label">Find a person</span>${ui.search("ds-search", "Name or username", "", "system-none")}</div></div>`,
      )}
      ${part(
        "Choices",
        "Use a segmented control for two to five views of the same thing.",
        `<div class="samples">${ui.segmented(
          "Dates",
          [
            ["month", "By month"],
            ["custom", "Custom dates"],
          ],
          "month",
          "system-none",
        )}${ui.checkbox("ds-check", "Late days only", true, "system-none")}${ui.toggle("ds-toggle", "Same time for all working days", true, "system-none")}</div>`,
      )}
      ${part("Status", "A small mark and a word. Outlined marks mean there is nothing to count yet, or something is missing.", `<ul class="statuses">${STATUSES.map(([key, label]) => `<li>${ui.status({ status: key, label })}</li>`).join("")}</ul>`)}
      ${part("Shift line", "One working day from start to end. The amber part is late time, and the marks are the punches.", days())}
      ${part("Minute bar", "Shows what is left this month. It turns amber at a quarter of the limit or less.", meters())}
      ${part("Notice", "For one thing that needs action or explaining.", `<div class="demo-narrow">${ui.notice("Tuesday has no punch-out", "", { end: ui.button("Add", { kind: "text" }) })}${ui.cutReason(rules.month(OT.admin.people[1], "2026-06", OT.admin.clock).cuts[0])}</div>`)}
      ${part("Table", "Numbers align right. Select a column name to sort. Rows open details.", table())}
      ${part("Things that float", "Try them. They close with Escape or a tap outside.", `<div class="samples">${ui.button("Open a sheet", { action: "system-sheet" })}${ui.button("Show a message", { action: "system-toast" })}${ui.iconButton("ellipsis", "Open a menu", { action: "system-menu", menu: true })}</div>`)}
      ${part("Empty and loading", "Say what will be here and how to start. While loading, keep the shape of the page.", `<div class="fields"><div class="card">${ui.empty("calendar-x", "No records in April", "You joined on 1 May 2026.")}</div><div class="card card__body stack"><div class="skeleton" style="width:40%"></div><div class="skeleton"></div><div class="skeleton" style="width:70%"></div></div></div>`)}
      ${part("Icons", "Lucide, 20 px or 16 px, always with the same line.", `<div class="icons">${["house", "calendar", "file-text", "settings", "clock", "users", "pencil", "download", "search", "circle-alert", "check", "ellipsis"].map((name) => ui.icon(name)).join("")}</div>`)}</div>`,
  };
})();
