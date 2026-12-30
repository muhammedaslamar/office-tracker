/* Admin: parts that every admin page shares. */
(() => {
  const { rules, ui } = OT;
  const startState = structuredClone(OT.admin);
  const resets = [];

  const people = () => OT.admin.people;
  const findPerson = (id) => people().find((person) => person.id === id);
  const clock = () => OT.admin.clock;
  const thisMonth = () => rules.monthOf(clock().today);
  const monthOf = (person, month = thisMonth()) => rules.month(person, month, clock());
  const firstName = (person) => ui.escape(person.name.split(" ")[0]);
  const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
  const matches = (query, ...texts) =>
    texts.join(" ").toLowerCase().includes(query.trim().toLowerCase());

  /** Every scene starts from the same people and no filters. */
  function reset() {
    Object.assign(OT.admin, structuredClone(startState));
    resets.forEach((run) => run());
  }

  /* Text for one value */
  const none = '<span class="muted" aria-hidden="true">-</span><span class="sr-only">None</span>';
  const timeOrNone = (minutes) => (minutes == null ? none : rules.time(minutes));
  const minutesOrNone = (minutes) => (minutes ? `${minutes} min` : none);
  const nextDay = (shift) => (shift.end > 1440 ? ' <span class="muted">next day</span>' : "");
  const shiftText = (shift) =>
    shift ? `${rules.time(shift.start)} to ${rules.time(shift.end)}${nextDay(shift)}` : "Week off";
  const punchText = (day) => {
    if (day.in == null) return "No punches";
    return day.out == null
      ? `In ${rules.time(day.in)}`
      : `${rules.time(day.in)} to ${rules.time(day.out)}`;
  };

  /** The late minutes have their own column, so the status is only a word. */
  const statusWord = (day) => {
    if (day.status === "leave") return day.leave === "full" ? "On leave" : day.label;
    if (day.status !== "late") return day.label;
    return day.leave ? `Late, ${rules.LEAVE_LABELS[day.leave].toLowerCase()}` : "Late";
  };
  const status = (day) => ui.status({ status: day.status, label: statusWord(day) });

  /* Parts of a table */
  const personLabel = (person) => `${ui.avatar(person.name)}<span>${ui.escape(person.name)}</span>`;
  const leftCell = (summary) =>
    `<div class="left-cell">${ui.meter(summary, true)}<span${summary.isLow ? ' class="late-text"' : ""}>${summary.left} min<span class="phone-only"> left</span></span></div>`;
  const menuButton = (person, action) =>
    ui.iconButton("ellipsis", `More for ${person.name}`, {
      action,
      data: { id: person.id },
      menu: true,
    });
  const menuColumn = { key: "menu", label: '<span class="sr-only">More</span>', sort: false };

  /** Puts rows in order. Empty values are always last, and rows that tie keep their given order. */
  function sortRows(rows, sort, values) {
    const read = values[sort.key];
    const sign = sort.direction === "ascending" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const [x, y] = [read(a), read(b)];
      if (x == null || y == null) return (x == null) - (y == null);
      return sign * (typeof x === "string" ? x.localeCompare(y) : x - y);
    });
  }
  /** The first click on a column of words starts at A, and on a column of numbers at the largest. */
  function changeSort(sort, key, wordKeys) {
    const first = wordKeys.includes(key) ? "ascending" : "descending";
    const other = first === "ascending" ? "descending" : "ascending";
    return { key, direction: sort.key === key && sort.direction === first ? other : first };
  }
  /** Phones have no table head, so sorting is a select there. options: ["late:descending", label] pairs. */
  const sortSelect = (id, options, sort, action) => {
    const value = `${sort.key}:${sort.direction}`;
    const known = options.some(([key]) => key === value);
    const shown = known ? options : [[value, "Sorted by column"], ...options];
    return `<div class="phone-only">${ui.select(id, "Sort", shown, value, { hideLabel: true, action })}</div>`;
  };
  const readSort = (element) => {
    const [key, direction] = element.value.split(":");
    return { key, direction };
  };

  /* A period is one month or custom dates */
  const firstDay = () =>
    people().reduce(
      (first, person) => (person.joined < first ? person.joined : first),
      clock().today,
    );
  function months() {
    const list = [];
    for (
      let month = thisMonth();
      month >= rules.monthOf(firstDay());
      month = rules.addMonths(month, -1)
    )
      list.push(month);
    return list;
  }
  const monthPeriod = (month = thisMonth()) => {
    const last = rules.daysInMonth(month).at(-1);
    return { month, from: `${month}-01`, to: last < clock().today ? last : clock().today };
  };
  const periodName = ({ month, from, to }) => {
    if (month) return rules.monthName(month);
    const start = from === to ? "" : `${rules.shortDate(from)} to `;
    return `${start}${rules.shortDate(to)} ${to.slice(0, 4)}`;
  };
  const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const monthSelect = (id, value, action, custom = false) => {
    const options = months().map((month) => [month, rules.monthName(month)]);
    if (custom) options.push(["custom", "Custom dates"]);
    return ui.select(id, "Period", options, value, { hideLabel: true, action });
  };
  function periodPicker(id, period, action) {
    const limits = `min="${firstDay()}" max="${clock().today}" data-action="${action}"`;
    const error = `Use ${rules.shortDate(firstDay())} to ${rules.shortDate(clock().today)}`;
    const dates = period.month
      ? ""
      : `<div class="period__dates">${[
          ["from", "From"],
          ["to", "To"],
        ]
          .map(([key, label]) =>
            ui.field(`${id}-${key}`, label, {
              type: "date",
              value: period[key],
              attrs: limits,
              error,
            }),
          )
          .join("")}</div>`;
    return `<div class="period">${monthSelect(`${id}-month`, period.month ?? "custom", action, true)}${dates}</div>`;
  }
  /** The new period after a change, or null while a typed date is not complete or not allowed. */
  function changePeriod(period, element) {
    if (element.matches("select"))
      return element.value === "custom" ? { ...period, month: null } : monthPeriod(element.value);
    if (!element.value || !element.checkValidity()) {
      element.closest(".field").classList.add("field--error");
      element.setAttribute("aria-invalid", "true");
      return null;
    }
    const next = { ...period, [element.id.endsWith("-from") ? "from" : "to"]: element.value };
    if (next.from > next.to) next.from = next.to = element.value;
    return next;
  }

  const downloadToast = (name, detail = "") =>
    ui.toast(`Prototype: ${slug(name)}.xlsx would download${detail ? `, ${detail}` : ""}`);
  const downloadPerson = (person, period = monthPeriod()) =>
    downloadToast(`${person.name} ${periodName(period)}`);

  const cutNotice = (person, cut) =>
    ui.notice(
      `Half-day salary cut on ${rules.date(cut.iso)}`,
      `${firstName(person)} reached ${cut.reached} late minutes and the limit is ${cut.limit}. The largest late day, ${cut.minutes} min, becomes a half-day cut. That leaves ${cut.after} min used.`,
    );

  /** Copies the text of an element. Older rules for local files need the second way. */
  async function copy(element) {
    try {
      await navigator.clipboard.writeText(element.textContent);
    } catch {
      getSelection().selectAllChildren(element);
      document.execCommand("copy");
      getSelection().removeAllRanges();
    }
  }

  OT.adminParts = {
    people,
    findPerson,
    clock,
    thisMonth,
    monthOf,
    firstName,
    plural,
    matches,
    reset,
    onReset: (run) => resets.push(run),
    none,
    timeOrNone,
    minutesOrNone,
    punchText,
    shiftText,
    statusWord,
    status,
    personLabel,
    leftCell,
    menuButton,
    menuColumn,
    sortRows,
    changeSort,
    sortSelect,
    readSort,
    monthPeriod,
    periodName,
    monthSelect,
    periodPicker,
    changePeriod,
    downloadToast,
    downloadPerson,
    cutNotice,
    copy,
  };
})();
