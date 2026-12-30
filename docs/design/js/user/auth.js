/* Log in, sign up, recovery code, forgot password and first setup.
   Also holds OT.userTools: small helpers that every user screen shares. */
(() => {
  const { ui, rules } = OT;

  /** Changes the person's data, draws the screen again and offers Undo. */
  function change(message, mutate) {
    const { me, clock, sample } = structuredClone(OT.user);
    ui.closeSheet();
    mutate(OT.user.me);
    OT.render();
    ui.toast(message, () => {
      Object.assign(OT.user, { me, clock, sample });
      OT.render();
    });
  }

  /** The shared rules know holidays only, so a single week off is stored as a holiday and named here. */
  function nameDay(person, day) {
    if (person.special[day.iso]?.weekOff) return { ...day, status: "off", label: "Week off" };
    if (!day.shift && day.in != null && day.status === "ontime")
      return { ...day, label: "Worked on a day off" };
    return day;
  }
  function month(key, person = OT.user.me) {
    const summary = rules.month(person, key, OT.user.clock);
    return { ...summary, days: summary.days.map((day) => nameDay(person, day)) };
  }
  function range(from, to) {
    const result = rules.range(OT.user.me, from, to, OT.user.clock);
    return { ...result, days: result.days.map((day) => nameDay(OT.user.me, day)) };
  }
  const dayOf = (iso, person) =>
    month(rules.monthOf(iso), person).days.find((day) => day.iso === iso);
  const setEntry = (person, iso, entry) => {
    const edited = iso < OT.user.clock.today ? OT.user.clock.today : person.entries[iso]?.edited;
    person.entries[iso] = edited ? { ...entry, edited } : entry;
  };

  /** Shows or clears the message under each field. errors: { fieldId: message }. Returns true when all is well. */
  function showErrors(root, errors, { focus = true } = {}) {
    for (const input of root.querySelectorAll(".field input")) {
      const message = errors[input.id];
      const text = document.getElementById(`${input.id}-error`);
      if (!text) continue;
      input.closest(".field").classList.toggle("field--error", Boolean(message));
      input.toggleAttribute("aria-invalid", Boolean(message));
      if (message) input.setAttribute("aria-invalid", "true");
      if (text.textContent !== (message ?? "")) text.textContent = message ?? "";
    }
    const first = Object.keys(errors).find((id) => errors[id]);
    if (first && focus) document.getElementById(first)?.focus();
    return !first;
  }
  const readForm = (form) =>
    Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
  const required = (values, messages) =>
    Object.fromEntries(Object.entries(messages).filter(([id]) => !values[id]));

  const passwordField = (id, label, options = {}) =>
    `<div class="password">${ui.field(id, label, { type: "password", autocomplete: "new-password", ...options })}${ui.iconButton("eye", `Show ${label.toLowerCase()}`, { action: "auth-show-password", data: { field: id } })}</div>`;

  function usernameError(username) {
    if (!username) return "Enter a username.";
    if (!/^[a-z0-9._-]+$/i.test(username)) return "Use only letters, numbers, dots and dashes.";
    const taken = OT.admin.people.some((person) => person.username === username.toLowerCase());
    if (taken && username.toLowerCase() !== OT.user.me.username)
      return "This username is taken. Try another one.";
  }

  /** Sample codes only. Every new code replaces the last one. */
  let codeCount = 0;
  const newCode = () => `SAMPLE-CODE-${String(++codeCount).padStart(4, "0")}`;
  const codeBox = (code) =>
    `<div class="code"><code id="recovery-code-text">${code}</code>${ui.button("Copy", { action: "auth-copy-code", iconName: "copy" })}</div>`;

  OT.userTools = {
    change,
    month,
    range,
    dayOf,
    setEntry,
    showErrors,
    readForm,
    required,
    passwordField,
    usernameError,
    newCode,
    codeBox,
  };

  /* Forms run the action named in data-form. Works with the button and with Enter. */
  document.addEventListener("submit", (event) => {
    const action = event.target.dataset.form;
    if (!action) return;
    event.preventDefault();
    OT.actions[action]?.(event.target, event);
  });

  /* A message goes away as soon as its field is corrected. */
  document.addEventListener("input", (event) => {
    const input = event.target;
    if (input.closest("[data-form] .field--error")) {
      input.closest(".field").classList.remove("field--error");
      input.removeAttribute("aria-invalid");
    }
  });

  /* Screens */
  let loginFailed = false;
  let loginNote = "";
  let recovery = null;

  const page = (title, text, content, wide = false) =>
    `<div class="auth"><div class="auth__box${wide ? " auth__box--wide" : ""}">${ui.brand()}<div class="auth__head"><h1>${title}</h1>${text ? `<p>${text}</p>` : ""}</div>${content}</div></div>`;
  const form = (action, content) =>
    `<form class="stack" data-form="${action}" novalidate>${content}</form>`;
  const submit = (label) =>
    ui.button(label, { kind: "primary", type: "submit", large: true, wide: true });
  const link = (href, label) => `<a class="link" href="#${href}">${label}</a>`;

  const logIn = () =>
    page(
      "Log in",
      "",
      (loginNote
        ? `<p class="auth__note" role="status">${ui.icon("check", true)}${loginNote}</p>`
        : "") +
        form(
          "auth-log-in",
          `<div id="log-in-error" role="alert">${loginFailed ? loginError() : ""}</div>${ui.field("login-username", "Username", { autocomplete: "username", attrs: 'autocapitalize="none"' })}${passwordField("login-password", "Password", { autocomplete: "current-password" })}${submit("Log in")}<p class="auth__links">${link("forgot-password", "Forgot password?")}</p>`,
        ) +
        `<p class="auth__foot">New here? ${link("sign-up", "Create an account")}</p>`,
    );
  const loginError = () =>
    ui.notice(
      "Username or password is not correct",
      "Check both and try again, or reset your password.",
    );

  const signUp = () =>
    page(
      "Create your account",
      "You need an invite code from your admin.",
      form(
        "auth-sign-up",
        `${ui.field("signup-name", "Name", { autocomplete: "name" })}${ui.field("signup-username", "Username", { autocomplete: "username", hint: "You use this to log in.", attrs: 'autocapitalize="none"' })}${passwordField("signup-password", "Password")}${ui.field("signup-code", "Invite code", { attrs: 'autocapitalize="characters"' })}<p class="auth__plain">${ui.icon("eye", true)}<span>The admin can see your attendance: punch times, late minutes and leave.</span></p>${submit("Create account")}`,
      ) + `<p class="auth__foot">Have an account? ${link("log-in", "Log in")}</p>`,
    );

  const recoveryCode = () => {
    if (!recovery)
      return page(
        "This code is no longer shown",
        "A recovery code is shown only once. You can make a new one in Settings.",
        `<p class="auth__foot">${link("log-in", "Go to log in")}</p>`,
      );
    return page(
      "Save your recovery code",
      "This is the only way to get back in if you forget your password. It is shown only once.",
      form(
        "auth-code-saved",
        `${codeBox(recovery.code)}<div>${ui.checkbox("code-saved", "I have saved this code", false, "auth-code-check")}</div>${ui.button("Continue", { kind: "primary", type: "submit", large: true, wide: true, disabled: true })}`,
      ),
    );
  };

  const forgotPassword = () =>
    page(
      "Set a new password",
      "Use the recovery code you saved when you joined.",
      form(
        "auth-reset",
        `${ui.field("reset-username", "Username", { autocomplete: "username", attrs: 'autocapitalize="none"' })}${ui.field("reset-code", "Recovery code", { hint: "You get a new code after this." })}${passwordField("reset-password", "New password")}${submit("Set new password")}`,
      ) + `<p class="auth__foot">${link("log-in", "Back to log in")}</p>`,
    );

  const firstSetup = () =>
    page(
      "Set your working hours",
      "Late minutes are counted from your start time. You can change this later in Settings.",
      form(
        "auth-setup",
        `${OT.shiftEditor.html()}${ui.field("setup-limit", "Late minutes allowed each month", { type: "number", inputmode: "numeric", value: rules.limitOf(OT.user.me, rules.monthOf(OT.user.clock.today)), attrs: 'min="1" max="600"', hint: "Over this limit, your largest late day becomes a half-day salary cut." })}${submit("Save and continue")}`,
      ),
      true,
    );

  Object.assign(OT.views, {
    "log-in": { area: "auth", render: logIn },
    "sign-up": { area: "auth", render: signUp },
    "recovery-code": { area: "auth", render: recoveryCode },
    "forgot-password": { area: "auth", render: forgotPassword },
    "first-setup": { area: "auth", render: firstSetup },
  });

  function newPerson(name, username) {
    const { today } = OT.user.clock;
    const { shifts, limits } = OT.user.me;
    return {
      ...structuredClone(OT.user.me),
      id: username.toLowerCase(),
      name,
      username: username.toLowerCase(),
      joined: today,
      shifts: [{ from: today, week: structuredClone(shifts.at(-1).week) }],
      limits: [{ from: rules.monthOf(today), minutes: limits.at(-1).minutes }],
      special: {},
      entries: {},
    };
  }

  function copyCode() {
    const text = document.getElementById("recovery-code-text");
    const inSheet = document.querySelector("dialog.sheet .code .button");
    const done = (message) => {
      const button = inSheet ?? document.querySelector(".code .button");
      button.innerHTML = `${ui.icon("check", true)}${message}`;
    };
    const selectText = () => {
      getSelection().selectAllChildren(text);
      done("Selected");
    };
    if (!navigator.clipboard) return selectText();
    navigator.clipboard.writeText(text.textContent).then(() => done("Copied"), selectText);
  }

  Object.assign(OT.actions, {
    "auth-show-password": (button) => {
      const input = document.getElementById(button.dataset.field);
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      const label = button.getAttribute("aria-label").replace(/^\w+/, show ? "Hide" : "Show");
      button.setAttribute("aria-label", label);
      button.title = label;
      button.innerHTML = ui.icon(show ? "eye-off" : "eye");
    },
    "auth-copy-code": copyCode,
    "auth-code-check": (input) => {
      input.closest("form").querySelector("[type=submit]").disabled = !input.checked;
    },
    /* Any sample values work. The password "wrong" shows the error. */
    "auth-log-in": (element) => {
      const values = readForm(element);
      const alert = document.getElementById("log-in-error");
      alert.innerHTML = "";
      const errors = required(values, {
        "login-username": "Enter your username.",
        "login-password": "Enter your password.",
      });
      if (!showErrors(element, errors)) return;
      if (values["login-password"] === "wrong") {
        alert.innerHTML = loginError();
        document.getElementById("login-password").select();
        return;
      }
      loginNote = "";
      OT.go("app-home");
    },
    "auth-sign-up": (element) => {
      const values = readForm(element);
      const errors = {
        ...required(values, {
          "signup-name": "Enter your name.",
          "signup-password": "Choose a password.",
          "signup-code": "Enter the invite code from your admin.",
        }),
      };
      const username = usernameError(values["signup-username"]);
      if (username) errors["signup-username"] = username;
      if (values["signup-code"] && values["signup-code"].toUpperCase() !== OT.admin.inviteCode)
        errors["signup-code"] =
          "This invite code does not work. Check it, or ask your admin for a new one.";
      const order = ["signup-name", "signup-username", "signup-password", "signup-code"];
      const sorted = Object.fromEntries(
        order.filter((id) => errors[id]).map((id) => [id, errors[id]]),
      );
      if (!showErrors(element, sorted)) return;
      OT.setSampleDay("before");
      OT.user.me = newPerson(values["signup-name"], values["signup-username"]);
      recovery = { code: newCode(), next: "first-setup" };
      OT.go("recovery-code");
    },
    "auth-code-saved": () => {
      const { next } = recovery;
      recovery = null;
      if (next === "first-setup") OT.shiftEditor.reset();
      else loginNote = "Your password is changed. Log in with it.";
      OT.go(next);
    },
    "auth-reset": (element) => {
      const errors = required(readForm(element), {
        "reset-username": "Enter your username.",
        "reset-code": "Enter your recovery code.",
        "reset-password": "Choose a new password.",
      });
      if (!showErrors(element, errors)) return;
      recovery = { code: newCode(), next: "log-in" };
      OT.go("recovery-code");
    },
    "auth-setup": (element) => {
      const limit = OT.shiftEditor.readLimit("setup-limit");
      const week = OT.shiftEditor.read({ focus: true });
      if (
        !showErrors(element, limit.error ? { "setup-limit": limit.error } : {}, {
          focus: Boolean(week),
        })
      )
        return;
      if (!week) return;
      OT.shiftEditor.apply(OT.user.me, week);
      OT.shiftEditor.applyLimit(OT.user.me, limit.minutes);
      OT.go("app-home");
    },
  });
  addEventListener("hashchange", () => {
    loginFailed = false;
    if (location.hash !== "#log-in") loginNote = "";
    if (OT.views[location.hash.slice(1)]?.area === "auth")
      document.querySelector(".toast")?.remove();
  });

  const scene = (name, title, prepare = () => {}) => {
    const hash = name === "log-in-error" ? "log-in" : name;
    OT.scenes[name] = {
      title,
      area: "auth",
      size: "phone",
      open(show) {
        OT.setSampleDay("before");
        loginFailed = false;
        loginNote = "";
        prepare();
        show(hash);
      },
    };
  };
  scene("sign-up", "Sign up");
  scene(
    "recovery-code",
    "Recovery code",
    () => (recovery = { code: "SAMPLE-CODE-0001", next: "first-setup" }),
  );
  scene("log-in", "Log in");
  scene("log-in-error", "Log in, wrong details", () => (loginFailed = true));
  scene("forgot-password", "Forgot password");
  scene("first-setup", "First setup", () => OT.shiftEditor.reset());
})();
