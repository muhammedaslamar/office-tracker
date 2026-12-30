/* Log in, sign up, recovery code, forgot password and first setup.
   Also holds OT.userTools: small helpers that every user screen shares. */
(() => {
  const { ui, rules } = OT;

  const month = (key, person = OT.user.me) => rules.month(person, key, OT.user.clock);
  const dayOf = (iso, person) =>
    month(rules.monthOf(iso), person).days.find((day) => day.iso === iso);

  const cutDates = (person) => {
    const { today } = OT.user.clock;
    return rules.range(person, person.joined, today, OT.user.clock).cuts.map((cut) => cut.iso);
  };
  /** Says which salary cuts a change adds or removes, or "" when they stay the same. */
  function cutNews(before, after) {
    const [old, now] = [cutDates(before), cutDates(after)];
    const added = now.filter((iso) => !old.includes(iso));
    const removed = old.filter((iso) => !now.includes(iso));
    const say = (days, one, many) => {
      if (!days.length) return "";
      return days.length === 1
        ? `${rules.date(days[0])} is ${one}.`
        : `${days.length} days are ${many}.`;
    };
    return [
      say(removed, "no longer a salary cut", "no longer salary cuts"),
      say(added, "now a half-day salary cut", "now half-day salary cuts"),
    ]
      .filter(Boolean)
      .join(" ");
  }
  function lateNews(before, after) {
    const { today } = OT.user.clock;
    const [old, { late }] = [dayOf(today, before).late, dayOf(today, after)];
    if (old === late) return "";
    return late ? `You are now ${late} min late today.` : "You are no longer late today.";
  }

  /* Focus: a control that is on screen, named by its data-* values or by a selector. */
  const isLost = () => ["BODY", "MAIN"].includes(document.activeElement?.tagName);
  function focusFirst(selectors) {
    for (const selector of selectors) {
      const target = [...document.querySelectorAll(selector)].find(
        (element) => element.checkVisibility() && !element.disabled,
      );
      if (target) return target.focus({ preventScroll: true });
    }
  }
  const selectorOf = (element) => {
    const { action, focus, iso, field } = element?.dataset ?? {};
    if (focus) return `[data-focus="${focus}"]`;
    const more = Object.entries({ iso, field }).filter(([, value]) => value);
    return action
      ? `[data-action="${action}"]:not(tr)${more.map(([key, value]) => `[data-${key}="${value}"]`).join("")}`
      : "main";
  };

  /** Changes the person's data, draws the screen again and offers Undo.
      A change to salary cuts or to today's late minutes is said in the message, after `short`.
      fallback: selectors that get focus when the control that was used is gone. */
  function change(message, mutate, { short = "Saved", isPunch = false, fallback = [] } = {}) {
    const { me, clock, sample } = structuredClone(OT.user);
    ui.closeSheet();
    const used = selectorOf(document.activeElement);
    mutate(OT.user.me);
    OT.render();
    if (isLost()) focusFirst(fallback);
    const cuts = cutNews(me, OT.user.me);
    const news = [cuts, isPunch ? "" : lateNews(me, OT.user.me)].filter(Boolean).join(" ");
    const start = isPunch || !news ? message : short;
    ui.toast(news ? `${start}. ${news}` : start, () => {
      Object.assign(OT.user, { me, clock, sample });
      OT.render();
      if (isLost()) focusFirst([used, ...fallback]);
    });
  }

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

  const PASSWORD_HINT = "At least 8 characters.";
  const newPasswordField = (id, label) => passwordField(id, label, { hint: PASSWORD_HINT });
  function passwordError(password) {
    if (!password) return "Enter a new password.";
    if (password.length < 8) return "Use at least 8 characters.";
  }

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
    dayOf,
    setEntry,
    showErrors,
    readForm,
    required,
    passwordField,
    newPasswordField,
    usernameError,
    passwordError,
    newCode,
    codeBox,
    cutNews,
    focusFirst,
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
    const form = input.closest("[data-form]");
    if (!form || !input.closest(".field--error")) return;
    /* The log-in message is about both fields together. */
    const loginMessage = document.getElementById("log-in-error");
    if (loginMessage?.innerHTML) {
      loginMessage.innerHTML = "";
      return showErrors(form, {});
    }
    input.closest(".field").classList.remove("field--error");
    input.removeAttribute("aria-invalid");
    document.getElementById(`${input.id}-error`).textContent = "";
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
          `<div id="log-in-error" role="alert">${loginFailed ? loginError() : ""}</div>${ui.field("login-username", "Username", { autocomplete: "username", showError: loginFailed, attrs: 'autocapitalize="none"' })}${passwordField("login-password", "Password", { autocomplete: "current-password", showError: loginFailed })}${submit("Log in")}<p class="auth__links">${link("forgot-password", "Forgot password?")}</p>`,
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
        `${ui.field("signup-name", "Name", { autocomplete: "name" })}${ui.field("signup-username", "Username", { autocomplete: "username", hint: "You use this to log in.", attrs: 'autocapitalize="none"' })}${newPasswordField("signup-password", "Password")}${ui.field("signup-code", "Invite code", { hint: `Prototype: use ${OT.admin.inviteCode}`, attrs: 'autocapitalize="characters"' })}<p class="auth__plain">${ui.icon("eye", true)}<span>The admin can see your attendance: punch times, late minutes and leave.</span></p>${submit("Create account")}`,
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
      "Use this code if you forget your password. It is shown only once.",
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
        `${ui.field("reset-username", "Username", { autocomplete: "username", attrs: 'autocapitalize="none"' })}${ui.field("reset-code", "Recovery code", { hint: "You get a new code after this." })}${newPasswordField("reset-password", "New password")}${submit("Set new password")}`,
      ) +
        `<div class="auth__foot"><p>No code? Ask your admin to reset your password.</p>${link("log-in", "Back to log in")}</div>`,
    );

  const firstSetup = () =>
    page(
      "Set your working hours",
      "Late minutes are counted from your start time. You can change this later in Settings.",
      form(
        "auth-setup",
        `${OT.shiftEditor.html()}${ui.field("setup-limit", "Late minutes allowed each month", { type: "number", inputmode: "numeric", value: rules.limitOf(OT.user.me, rules.monthOf(OT.user.clock.today)), attrs: 'min="1" max="600"', hint: "If you go over this limit, your biggest late day becomes a half-day salary cut." })}${submit("Save and continue")}`,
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
        for (const id of ["login-username", "login-password"]) {
          const input = document.getElementById(id);
          input.setAttribute("aria-invalid", "true");
          input.closest(".field").classList.add("field--error");
        }
        return document.getElementById("login-password").focus();
      }
      loginNote = "";
      OT.go("app-home");
    },
    "auth-sign-up": (element) => {
      const values = readForm(element);
      const errors = {
        ...required(values, {
          "signup-name": "Enter your name.",
          "signup-code": "Enter the invite code from your admin.",
        }),
      };
      const username = usernameError(values["signup-username"]);
      if (username) errors["signup-username"] = username;
      const password = passwordError(values["signup-password"]);
      if (password) errors["signup-password"] = password;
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
      const values = readForm(element);
      const errors = required(values, {
        "reset-username": "Enter your username.",
        "reset-code": "Enter your recovery code.",
      });
      const password = passwordError(values["reset-password"]);
      if (password) errors["reset-password"] = password;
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
  /* Back must not lose a code that is shown once. Leaving for another part of the preview is fine. */
  addEventListener("hashchange", () => {
    if (!recovery || location.hash === "#recovery-code") return;
    if (OT.views[location.hash.slice(1)]?.area !== "auth") recovery = null;
    else {
      OT.go("recovery-code");
      setTimeout(() => ui.toast("Save your recovery code first"), 100);
    }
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
