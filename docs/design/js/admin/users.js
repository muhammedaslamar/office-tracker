/* Admin: accounts. Reset a password, disable, enable or delete a person, and change the invite code. */
(() => {
  const { rules, ui, adminParts: parts } = OT;
  const SORTS = [
    ["name:ascending", "Name"],
    ["last:descending", "Last punch"],
    ["joined:descending", "Newest account"],
  ];
  const state = {};
  const reset = () =>
    Object.assign(state, {
      account: "all",
      query: "",
      sort: { key: "name", direction: "ascending" },
    });
  reset();
  parts.onReset(reset);

  /** The newest punch of a person. A night shift can end on the next day. */
  function lastPunch(person) {
    const iso = Object.keys(person.entries)
      .filter((key) => person.entries[key].in != null)
      .sort()
      .at(-1);
    if (!iso) return null;
    const minutes = person.entries[iso].out ?? person.entries[iso].in;
    return { iso: rules.addDays(iso, Math.floor(minutes / 1440)), minutes: minutes % 1440 };
  }
  function lastPunchText(person) {
    const last = lastPunch(person);
    if (!last) return "Never";
    const day = last.iso === parts.clock().today ? "Today" : rules.date(last.iso);
    return `${day}, ${rules.time(last.minutes)}`;
  }
  const account = (person) =>
    ui.status(
      person.active ? { status: "ontime", label: "Active" } : { status: "off", label: "Disabled" },
    );
  parts.account = account;

  const values = {
    name: (person) => person.name,
    username: (person) => person.username,
    joined: (person) => person.joined,
    last: (person) => {
      const last = lastPunch(person);
      return last && `${last.iso} ${rules.toInput(last.minutes)}`;
    },
    account: (person) => (person.active ? "Active" : "Disabled"),
  };
  const COLUMNS = [
    { key: "name", label: "Name" },
    { key: "username", label: "Username" },
    { key: "joined", label: "Joined" },
    { key: "last", label: "Last punch" },
    { key: "account", label: "Account" },
    parts.menuColumn,
  ];

  const row = (person) => `<tr data-action="admin-users-open" data-id="${person.id}">
    <td class="cell-name"><a class="person" href="#admin-user-${person.id}" data-action="admin-users-open" data-id="${person.id}">${parts.personLabel(person)}</a></td>
    <td>${ui.escape(person.username)}</td>
    <td>${rules.shortDate(person.joined)} ${person.joined.slice(0, 4)}</td>
    <td>${lastPunchText(person)}</td>
    <td class="cell-status">${account(person)}</td>
    <td class="cell-menu">${parts.menuButton(person, "admin-users-menu")}</td>
    <td class="cell-detail">Last punch: ${lastPunchText(person)}</td></tr>`;

  const inviteLine = () =>
    `<div class="invite"><p>Invite code<span class="wide-text"> for new people</span>: <code id="admin-invite-code">${ui.escape(OT.admin.inviteCode)}</code></p>${ui.iconButton("copy", "Copy invite code", { action: "admin-invite-copy" })}${ui.button("Change code", { kind: "text", action: "admin-invite-change" })}</div>`;

  const isShown = (person) =>
    (state.account === "all" || person.active === (state.account === "active")) &&
    parts.matches(state.query, person.name, person.username);

  function render() {
    const all = parts.people();
    const active = all.filter((person) => person.active).length;
    const shown = all.filter(isShown);
    const groups = [
      ["all", "All", all.length],
      ["active", "Active", active],
      ["disabled", "Disabled", all.length - active],
    ];
    const table = shown.length
      ? `<table class="table admin-table admin-table--users"><caption class="sr-only">User accounts</caption>${ui.tableHead(COLUMNS, state.sort, "admin-users-sort")}<tbody>${parts.sortRows(shown, state.sort, values).map(row).join("")}</tbody></table>`
      : ui.empty(
          "users",
          "Nobody matches",
          "Try another name or account state.",
          ui.button("Clear filters", { action: "admin-users-clear" }),
        );
    return `<div class="admin-page">
      <header class="page-head"><h1>Users</h1>${inviteLine()}</header>
      <section class="card table-card" aria-label="Accounts">
        <div class="toolbar toolbar--users">${ui.segmented("Account", groups, state.account, "admin-users-account")}
          ${ui.search("admin-users-search", "Find a person", state.query, "admin-users-search")}
          ${parts.sortSelect("admin-users-order", SORTS, state.sort, "admin-users-order")}</div>
        ${table}
      </section></div>`;
  }

  /* Dialogs and account changes */
  function setActive(person, active) {
    const save = (value) => {
      person.active = value;
      OT.render();
    };
    save(active);
    const name = ui.escape(person.name);
    ui.toast(active ? `${name} can log in again` : `${name} is disabled and cannot log in`, () =>
      save(!active),
    );
  }

  const cancel = ui.button("Cancel", { action: "close-sheet" });

  function openReset(person) {
    ui.openSheet({
      title: `Reset password for ${ui.escape(person.name)}`,
      body: `<p>The current password stops working. You get a temporary password to give to ${ui.escape(parts.firstName(person))}.</p>`,
      foot: `${cancel}${ui.button("Create password", { kind: "primary", action: "admin-reset-create", data: { id: person.id } })}`,
    });
  }
  function showPassword(person) {
    /* Always the same one: the prototype has no real accounts. */
    const password = "SAMPLE-PASS-4821";
    ui.openSheet({
      locked: true,
      title: `Temporary password for ${ui.escape(person.name)}`,
      body: `<div class="secret"><code id="admin-password">${password}</code>${ui.button("Copy", { iconName: "copy", action: "admin-reset-copy" })}</div><p>It is shown only once. Copy it before you close this.</p>`,
      foot: ui.button("Done", { kind: "primary", action: "close-sheet" }),
    });
  }

  function openDelete(person) {
    const records = Object.values(person.entries).length;
    const username = ui.escape(person.username);
    const sheet = ui.openSheet({
      title: `Delete ${ui.escape(person.name)}?`,
      body: `<p>This deletes the account, ${ui.plural(records, "attendance record")}, the leave days and the shift. It cannot be undone.</p><p class="muted">To only stop ${ui.escape(parts.firstName(person))} from logging in, disable the account.</p>${ui.field("admin-delete-name", `Type <b>${username}</b> to confirm`, { attrs: 'autocapitalize="none" spellcheck="false"' })}`,
      foot: `${cancel}${ui.button("Delete user", { kind: "danger", action: "admin-delete-confirm", data: { id: person.id }, disabled: true })}`,
    });
    const input = sheet.querySelector("#admin-delete-name");
    const confirm = sheet.querySelector('[data-action="admin-delete-confirm"]');
    input.addEventListener("input", () => {
      confirm.disabled = input.value.trim() !== person.username;
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      /* Focus moves to a row button, which must not get the same key press. */
      event.preventDefault();
      confirm.click();
    });
  }
  function deletePerson(id) {
    const person = parts.findPerson(id);
    const menus = () => [...document.querySelectorAll(".cell-menu button")];
    const place = menus().findIndex((button) => button.dataset.id === id);
    OT.admin.people = parts.people().filter((other) => other !== person);
    ui.closeSheet();
    OT.render();
    /* The row is gone, so focus goes to the next one. */
    const next = menus().at(place) ?? menus().at(-1);
    if (next) next.focus();
    else parts.focusOn("admin-users-search");
    ui.toast(`${ui.escape(person.name)} was deleted`);
  }

  const nextCode = (code) => {
    const [, name, number] = code.match(/^(.*?)(?:-(\d+))?$/);
    return `${name}-${Number(number ?? 1) + 1}`;
  };

  OT.views["admin-users"] = { area: "admin", nav: "admin-users", render };

  const change = (values) => {
    Object.assign(state, values);
    OT.render();
  };
  const filter = (values) => {
    change(values);
    parts.announceCount(ui.plural(parts.people().filter(isShown).length, "person", "people"));
  };
  Object.assign(OT.actions, {
    "admin-users-search": (element) => filter({ query: element.value }),
    "admin-users-account": (element) => filter({ account: element.dataset.value }),
    "admin-users-clear": () => {
      filter({ account: "all", query: "" });
      parts.focusOn("admin-users-search");
    },
    "admin-users-sort": (element) =>
      change({
        sort: parts.changeSort(state.sort, element.dataset.key, ["name", "username", "account"]),
      }),
    "admin-users-order": (element) => change({ sort: parts.readSort(element) }),
    "admin-users-open": (element, event) => parts.openFrom(element, event),
    "admin-users-menu": (element) => {
      const person = parts.findPerson(element.dataset.id);
      ui.openMenu(element, [
        { label: "Open", iconName: "file-text", run: () => parts.openUser(person.id) },
        { label: "Reset password", iconName: "key-round", run: () => openReset(person) },
        person.active
          ? { label: "Disable", iconName: "user-x", run: () => setActive(person, false) }
          : { label: "Enable", iconName: "user-check", run: () => setActive(person, true) },
        { label: "Delete", iconName: "trash-2", danger: true, run: () => openDelete(person) },
      ]);
    },
    "admin-reset-create": (element) => showPassword(parts.findPerson(element.dataset.id)),
    "admin-reset-copy": async (element) => {
      await parts.copy(document.getElementById("admin-password"));
      element.innerHTML = `${ui.icon("check", true)}Copied`;
    },
    "admin-delete-confirm": (element) => deletePerson(element.dataset.id),
    "admin-invite-copy": async () => {
      await parts.copy(document.getElementById("admin-invite-code"));
      ui.toast("Invite code copied");
    },
    "admin-invite-change": () =>
      ui.openSheet({
        title: "Change the invite code?",
        body: `<p>The old code, ${ui.escape(OT.admin.inviteCode)}, stops working at once. People who already have an account are not affected.</p>`,
        foot: `${cancel}${ui.button("Change code", { kind: "primary", action: "admin-invite-confirm" })}`,
      }),
    "admin-invite-confirm": () => {
      OT.admin.inviteCode = nextCode(OT.admin.inviteCode);
      ui.closeSheet();
      OT.render();
      ui.toast(`The new invite code is ${ui.escape(OT.admin.inviteCode)}`);
    },
  });

  const openUsers = (show) => {
    parts.reset();
    show("admin-users");
  };
  OT.scenes["admin-users"] = { title: "Users", area: "admin", size: "desktop", open: openUsers };
  OT.scenes["admin-delete-user"] = {
    title: "Delete a user",
    area: "admin",
    size: "desktop",
    open(show) {
      openUsers(show);
      openDelete(parts.findPerson("ines-falk"));
    },
  };
})();
