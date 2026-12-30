/* Routes, the app frame and click handling.
   OT.views[name] = { area, nav, render(param), after?(root, param) }. "#admin-user-owen-hart" opens "admin-user" with "owen-hart".
   OT.actions[name] = (element, event) => {}. Runs for clicks, and for changes of inputs and selects.
   OT.scenes[name] = { title, area, size, open() }. A ready-made moment for the "All screens" page. */
(() => {
  const { ui } = OT;
  OT.views = {};
  OT.scenes = {};
  OT.actions = { "close-sheet": () => ui.closeSheet() };

  const NAV = {
    user: [
      ["app-home", "house", "Home"],
      ["app-calendar", "calendar", "Calendar"],
      ["app-reports", "file-text", "Reports"],
      ["app-settings", "settings", "Settings"],
    ],
    admin: [
      ["admin-today", "clock", "Today"],
      ["admin-attendance", "list", "Attendance"],
      ["admin-summary", "chart-no-axes-column", "Summary"],
      ["admin-users", "users", "Users"],
    ],
  };
  const AREAS = [
    ["app-home", "User app", ["user", "auth"]],
    ["admin-today", "Admin", ["admin"]],
    ["all-screens", "Screens", ["screens"]],
    ["design-system", "System", ["system"]],
  ];

  function resolve(hash) {
    const name = hash || "app-home";
    const key = Object.keys(OT.views)
      .filter((k) => name === k || name.startsWith(`${k}-`))
      .sort((a, b) => b.length - a.length)[0];
    return key
      ? { key, view: OT.views[key], param: name.slice(key.length + 1) }
      : resolve("app-home");
  }

  const previewBar = (area) => {
    if (OT.embedded) return "";
    const sample =
      area === "user"
        ? `<label><span>Sample day</span><select aria-label="Sample day" data-action="sample-day">${Object.entries(
            OT.SAMPLE_DAYS,
          )
            .map(
              ([key, day]) =>
                `<option value="${key}"${key === OT.user.sample ? " selected" : ""}>${day.label}</option>`,
            )
            .join("")}</select></label>`
        : "";
    return `<header class="preview-bar"><p>Design preview</p><nav aria-label="Preview">${AREAS.map(([href, label, areas]) => `<a href="#${href}"${areas.includes(area) ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>${sample}</header>`;
  };

  function frame(view, content) {
    const items = NAV[view.area];
    if (!items) return `<main id="main" tabindex="-1">${content}</main>`;
    const name = view.area === "admin" ? "Sample Admin" : OT.user.me.name;
    return `<div class="shell shell--${view.area}"><aside class="shell__side"><div class="shell__brand">${ui.brand()}</div><nav class="shell__nav" aria-label="Main">${items.map(([href, iconName, label]) => `<a href="#${href}"${href === view.nav ? ' aria-current="page"' : ""}>${ui.icon(iconName)}${label}</a>`).join("")}</nav><div class="shell__me">${ui.avatar(name)}<span>${name}</span>${ui.iconButton("log-out", "Log out", { action: "log-out" })}</div></aside><main class="shell__main" id="main" tabindex="-1">${content}</main></div>`;
  }

  /** Draws the current route again. Keeps focus and scroll, so a filter or a sort feels in place. */
  let lastHash;
  OT.render = () => {
    const hash = location.hash.slice(1);
    if (hash.startsWith("scene-")) return openScene(hash.slice(6));
    draw(hash);
  };
  function draw(hash) {
    const { view, param } = resolve(hash);
    const root = document.getElementById("app");
    const active = document.activeElement;
    const focus =
      active?.id && active.id !== "main" ? { id: active.id, at: active.selectionStart } : null;
    const action = active?.dataset?.action && root.contains(active) ? { ...active.dataset } : null;
    root.innerHTML = previewBar(view.area) + frame(view, view.render(param));
    view.after?.(root, param);
    if (hash !== lastHash) {
      scrollTo(0, 0);
      if (lastHash !== undefined) document.getElementById("main").focus({ preventScroll: true });
    } else if (focus) {
      const element = document.getElementById(focus.id);
      element?.focus({ preventScroll: true });
      if (focus.at != null && element?.type === "search")
        element.setSelectionRange(focus.at, focus.at);
    } else if (action) {
      [...root.querySelectorAll(`[data-action="${action.action}"]`)]
        .find((el) => Object.entries(action).every(([k, v]) => el.dataset[k] === v))
        ?.focus({ preventScroll: true });
    }
    lastHash = hash;
  }

  function openScene(name) {
    const scene = OT.scenes[name];
    if (!scene) return draw("app-home");
    scene.open((hash) => {
      history.replaceState(null, "", `#${hash}`);
      draw(hash);
    });
  }

  OT.go = (hash) => {
    if (location.hash === `#${hash}`) OT.render();
    else location.hash = hash;
  };

  Object.assign(OT.actions, {
    "sample-day": (element) => {
      OT.setSampleDay(element.value);
      OT.go("app-home");
      OT.render();
    },
    "log-out": () => OT.go("log-in"),
  });

  const run = (event) => {
    const element = event.target.closest?.("[data-action]");
    if (!element) return;
    const isInput = element.matches("input, select");
    const wanted = !isInput ? "click" : element.type === "search" ? "input" : "change";
    if (event.type === wanted) OT.actions[element.dataset.action]?.(element, event);
  };
  for (const type of ["click", "change", "input"]) document.addEventListener(type, run);
  /* Rows that open something also work with the keyboard. */
  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.matches("tr[data-action]")) event.target.click();
  });
  addEventListener("hashchange", () => {
    ui.closeSheet();
    OT.render();
  });
  addEventListener("DOMContentLoaded", () => {
    document.body.classList.toggle("is-embedded", Boolean(OT.embedded));
    OT.render();
  });
})();
