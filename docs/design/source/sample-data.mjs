/* Made-up people and times. The month is June 2026 and "today" is Wednesday 17 June, 11:20 am. */
export const TODAY = 17;
export const HOLIDAY = 15;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const weekday = (day) => WEEKDAYS[day % 7]; // 1 June 2026 is a Monday
export const clock = (minutes) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  const hour = Math.floor(m / 60);
  return `${hour % 12 || 12}:${String(m % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
};

/** late: { day: minutes }. now: what the person's row says today. */
const people = [
  {
    name: "Nila Varma",
    late: { 2: 4, 4: 2, 8: 9, 10: 7, 12: 25, 17: 11 },
    leave: { 9: "Leave" },
    missing: 16,
  },
  { name: "Owen Hart", late: { 2: 40, 5: 50, 11: 30, 16: 25 }, leave: { 9: "Leave" } },
  { name: "Tara Quill", late: { 3: 12, 17: 6 }, leave: {} },
  { name: "Milo Brandt", late: { 1: 18, 9: 22, 12: 31, 17: 19 }, leave: {} },
  { name: "Asha Penrose", late: {}, leave: { 17: "Leave", 16: "Leave" } },
  { name: "Joss Linden", late: { 4: 8 }, leave: {}, now: "waiting" },
  { name: "Ravi Solano", late: { 5: 3, 10: 14 }, leave: {}, start: 1320, end: 1800, now: "later" },
  { name: "Elin Marsh", late: { 2: 55, 3: 20, 10: 48, 17: 5 }, leave: {}, start: 480, end: 1020 },
  { name: "Theo Vance", late: { 11: 6 }, leave: { 4: "First-half leave" } },
  { name: "Priya Lowell", late: { 8: 16, 16: 9 }, leave: {}, missing: 11 },
  { name: "Callum Reyes", late: {}, leave: { 17: "Leave" } },
  { name: "Ines Falk", late: { 1: 27, 12: 33 }, leave: {}, now: "waiting" },
];

/** Same rule the app will use: over the limit, cut the largest day (earlier on a tie), repeat. */
export function totals(late, limit = 120) {
  const days = Object.entries(late).map(([day, minutes]) => ({ day: Number(day), minutes }));
  const cuts = [];
  let counted = days.reduce((sum, d) => sum + d.minutes, 0);
  const reached = counted;
  while (counted > limit) {
    const open = days.filter((d) => !cuts.includes(d));
    const largest = open.reduce((a, b) => (b.minutes > a.minutes ? b : a));
    cuts.push(largest);
    counted -= largest.minutes;
  }
  return { days, cuts, counted, reached, limit, left: limit - counted };
}

function dayRecord(person, day, index) {
  const { start = 570, end = 1110, late, leave, missing, now } = person;
  const base = {
    day,
    weekday: weekday(day),
    late: 0,
    shift: `${clock(start)} – ${clock(end)}`,
    night: end > 1440,
  };
  if (weekday(day) === "Sun" || weekday(day) === "Sat")
    return { ...base, status: "off", label: "Week off", shift: "" };
  if (day === HOLIDAY) return { ...base, status: "holiday", label: "Holiday" };
  if (leave[day] === "Leave") return { ...base, status: "leave", label: "Leave" };
  if (day === TODAY && now === "waiting")
    return { ...base, status: "missing", label: "Not punched in" };
  if (day === TODAY && now === "later")
    return { ...base, status: "waiting", label: "Shift not started" };
  const early = 1 + ((day * 7 + index * 5) % 13);
  const minutes = late[day] ?? 0;
  const halfDay = leave[day] === "First-half leave";
  const from = halfDay ? (start + end) / 2 : start;
  const record = { ...base, in: clock(minutes ? from + minutes : from - early), late: minutes };
  if (day < TODAY && day !== missing) record.out = clock(end + ((day * 3 + index) % 15));
  if (day === missing) return { ...record, status: "missing", label: "No punch-out" };
  if (totals(late).cuts.some((cut) => cut.day === day))
    return { ...record, status: "cut", label: "Half-day cut" };
  if (halfDay) return { ...record, status: "leave", label: "First-half leave" };
  if (minutes) return { ...record, status: "late", label: "Late" };
  return { ...record, status: "ontime", label: "On time" };
}

export const users = people.map((person, index) => ({
  ...person,
  username: person.name.toLowerCase().replace(" ", "."),
  records: Array.from({ length: TODAY }, (_, i) => dayRecord(person, i + 1, index)),
  month: totals(person.late),
}));
