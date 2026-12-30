/* Dates, times and the late-minute rules used by the sample data. This is mock-up code, not app code. */
(() => {
  const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH_NAMES =
    "January February March April May June July August September October November December".split(
      " ",
    );

  const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
  const toIso = (date) => date.toISOString().slice(0, 10);
  const addDays = (iso, count) => {
    const date = toDate(iso);
    date.setUTCDate(date.getUTCDate() + count);
    return toIso(date);
  };
  const weekday = (iso) => WEEKDAYS[toDate(iso).getUTCDay()];
  const monthOf = (iso) => iso.slice(0, 7);
  const addMonths = (month, count) => {
    const date = toDate(`${month}-01`);
    date.setUTCMonth(date.getUTCMonth() + count);
    return toIso(date).slice(0, 7);
  };
  const daysInMonth = (month) => {
    const last = toDate(`${addMonths(month, 1)}-01`);
    last.setUTCDate(0);
    return Array.from(
      { length: last.getUTCDate() },
      (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
    );
  };
  const daysBetween = (from, to) => {
    const days = [];
    for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
    return days;
  };

  /** 581 becomes "9:41 am". Times are minutes after midnight on the work date, so a night shift can pass 1440. */
  const time = (minutes) => {
    const m = minutes % 1440;
    const hour = Math.floor(m / 60);
    return `${hour % 12 || 12}:${String(m % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
  };
  /** Values for <input type="time">. */
  const toInput = (minutes) =>
    minutes == null
      ? ""
      : `${String(Math.floor((minutes % 1440) / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  const fromInput = (value) =>
    value ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : null;

  /** "Fri 12 June", or "Friday 12 June" with long. */
  const date = (iso, { long = false, year = false } = {}) => {
    const d = toDate(iso);
    const name = DAY_NAMES[d.getUTCDay()];
    const text = `${long ? name : name.slice(0, 3)} ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]}`;
    return year ? `${text} ${d.getUTCFullYear()}` : text;
  };
  const shortDate = (iso) =>
    `${toDate(iso).getUTCDate()} ${MONTH_NAMES[toDate(iso).getUTCMonth()]}`;
  const monthName = (month, year = true) =>
    MONTH_NAMES[Number(month.slice(5)) - 1] + (year ? ` ${month.slice(0, 4)}` : "");

  /** The version that applied on a date, so old reports never change. */
  const versionOn = (history, key) => history.filter((v) => v.from <= key).at(-1) ?? history[0];
  const limitOf = (person, month) => versionOn(person.limits, month).minutes;
  const shiftOf = (person, iso) => {
    const special = person.special[iso];
    if (special?.holiday || special?.weekOff) return null;
    if (special) return { start: special.start, end: special.end };
    return versionOn(person.shifts, iso).week[weekday(iso)];
  };

  /** Leave moves the start or the end of the day to the middle of the shift. */
  const expected = (shift, leave) => {
    const middle = (shift.start + shift.end) / 2;
    return {
      start: leave === "first" ? middle : shift.start,
      end: leave === "second" ? middle : shift.end,
    };
  };

  const LEAVE_LABELS = { full: "Leave", first: "First-half leave", second: "Second-half leave" };

  const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const countLeave = (days) =>
    days.reduce((sum, day) => sum + ({ full: 1, first: 0.5, second: 0.5 }[day.leave] ?? 0), 0);

  /** Everything known about one day, before half-day cuts are decided. */
  function readDay(person, iso, clock) {
    const entry = person.entries[iso] ?? {};
    const shift = shiftOf(person, iso);
    const day = {
      iso,
      shift,
      in: entry.in,
      out: entry.out,
      leave: entry.leave,
      edited: entry.edited,
      late: 0,
      early: 0,
    };
    const as = (status, label) => ({ ...day, status, label });

    if (iso < person.joined) return as("none", "No record");
    if (person.special[iso]?.weekOff && day.in == null) return as("off", "Week off");
    if (person.special[iso]?.holiday) return as("holiday", "Holiday");
    if (!shift && day.in == null) return as("off", "Week off");
    if (day.leave === "full") return as("leave", "Leave");
    if (day.in == null) {
      if (day.leave && iso >= clock.today) return as("leave", LEAVE_LABELS[day.leave]);
      if (iso > clock.today) return as("upcoming", "To come");
      if (iso < clock.today) return as("missing", "No punches");
      return clock.now < shift.start
        ? as("not-started", "Shift not started")
        : as("not-in", "Not punched in");
    }
    if (shift) {
      const due = expected(shift, day.leave);
      day.late = Math.max(0, day.in - due.start);
      day.early = day.out == null ? 0 : Math.max(0, due.end - day.out);
    }
    if (day.out == null && iso < clock.today) return as("missing", "No punch-out");
    if (day.late) return as("late", `${day.late} min late`);
    if (day.leave) return as("leave", LEAVE_LABELS[day.leave]);
    return as("ontime", shift ? "On time" : "Worked on a day off");
  }

  /** Over the limit: cut the largest late day (the earlier one on a tie) and repeat until the rest fits. */
  function findCuts(days, limit) {
    const cuts = [];
    let total = days.reduce((sum, day) => sum + day.late, 0);
    while (total > limit) {
      const open = days.filter((day) => day.late && !cuts.some((cut) => cut.iso === day.iso));
      const largest = open.reduce((a, b) => (b.late > a.late ? b : a));
      cuts.push({
        iso: largest.iso,
        minutes: largest.late,
        reached: total,
        after: total - largest.late,
        limit,
      });
      total -= largest.late;
    }
    return { cuts: cuts.map((cut) => ({ ...cut, used: total })), used: total };
  }

  function month(person, monthKey, clock) {
    const limit = limitOf(person, monthKey);
    const read = daysInMonth(monthKey).map((iso) => readDay(person, iso, clock));
    const { cuts, used } = findCuts(read, limit);
    const days = read.map((day) =>
      cuts.some((cut) => cut.iso === day.iso)
        ? { ...day, status: "cut", label: "Half-day cut" }
        : day,
    );
    const count = (test) => days.filter(test).length;
    return {
      month: monthKey,
      days,
      cuts,
      used,
      limit,
      left: limit - used,
      isLow: limit - used <= limit / 4,
      lateDays: count((d) => d.late > 0),
      leaveDays: countLeave(days),
      missing: count((d) => d.status === "missing"),
    };
  }

  /** Days for a custom range. Cuts still follow each calendar month. */
  function range(person, from, to, clock) {
    const months = [...new Set(daysBetween(from, to).map(monthOf))].map((key) =>
      month(person, key, clock),
    );
    const inRange = (item) => item.iso >= from && item.iso <= to;
    return {
      days: months.flatMap((m) => m.days).filter(inRange),
      cuts: months.flatMap((m) => m.cuts).filter(inRange),
    };
  }

  const dayOf = (person, iso, clock) =>
    month(person, monthOf(iso), clock).days.find((d) => d.iso === iso);

  /** The next working day and the latest arrival that stays inside the limit. */
  function safeArrival(person, clock) {
    const summary = month(person, monthOf(clock.today), clock);
    const today = summary.days.find((d) => d.iso === clock.today);
    let iso = clock.today;
    if (today.in != null || !today.shift || today.leave === "full") {
      const isFree = (day) => !shiftOf(person, day) || person.entries[day]?.leave === "full";
      const nextDays = daysBetween(addDays(iso, 1), addDays(iso, 60));
      iso = nextDays.find((day) => !isFree(day));
      if (!iso) return null;
    }
    const left =
      monthOf(iso) === monthOf(clock.today) ? summary.left : limitOf(person, monthOf(iso));
    const start = expected(shiftOf(person, iso), person.entries[iso]?.leave).start;
    return { iso, time: start + left };
  }

  /** "Mon to Fri, 9:30 am to 6:30 pm" for each group of days with the same times. */
  function describeWeek(week) {
    const groups = [];
    for (const key of WEEK) {
      const text = week[key]
        ? `${time(week[key].start)} to ${time(week[key].end)}${week[key].end > 1440 ? ", ends next day" : ""}`
        : "Week off";
      const last = groups.at(-1);
      if (last?.text === text) last.to = key;
      else groups.push({ from: key, to: key, text });
    }
    const name = (key) => key[0].toUpperCase() + key.slice(1);
    return groups.map((g) => ({
      days:
        g.from === g.to
          ? name(g.from)
          : `${name(g.from)} ${WEEK.indexOf(g.to) - WEEK.indexOf(g.from) === 1 ? "and" : "to"} ${name(g.to)}`,
      text: g.text,
    }));
  }

  OT.rules = {
    WEEK,
    countLeave,
    addDays,
    addMonths,
    daysInMonth,
    daysBetween,
    weekday,
    monthOf,
    time,
    toInput,
    fromInput,
    date,
    shortDate,
    monthName,
    limitOf,
    shiftOf,
    expected,
    month,
    range,
    dayOf,
    safeArrival,
    describeWeek,
    LEAVE_LABELS,
  };
})();
