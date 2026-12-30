import { icon, logo } from "./icons.mjs";
import {
  calendar,
  checkbox,
  choices,
  field,
  legend,
  minuteBar,
  monthPicker,
  select,
  tag,
} from "./parts.mjs";
import { TODAY, clock, totals, users, weekday } from "./sample-data.mjs";

const nila = users[0];
const lateBeforeToday = { ...nila.late };
delete lateBeforeToday[TODAY];

const statusbar = (time) =>
  `<div class="statusbar" aria-hidden="true"><span>${time}</span><i></i></div>`;
const tabs = (current) =>
  `<nav class="tabs" aria-label="Main">${[
    ["home-before", "home", "Home"],
    ["calendar", "calendar", "Calendar"],
    ["reports", "report", "Reports"],
    ["settings", "settings", "Settings"],
  ]
    .map(
      ([file, image, label]) =>
        `<a href="${file}.html"${label === current ? ' aria-current="page"' : ""}>${icon(image)}${label}</a>`,
    )
    .join("")}</nav>`;
const brand = `<p class="brand">${logo}Office Tracker</p>`;
const auth = (body) => `${statusbar("9:12")}<main class="auth">${brand}${body}</main>`;
const back = (href, title) =>
  `${statusbar("9:12")}<header class="topbar topbar--back"><a class="icon-button" href="${href}" aria-label="Back">${icon("back")}</a><h1>${title}</h1></header>`;

const signup = auth(`
<div><h1>Create your account</h1><p class="soft">Already have one? <a href="login.html"><b>Log in</b></a></p></div>
<form>
${field("name", "Name", "Nila Varma", { autocomplete: "name" })}
${field("username", "Username", "nila.varma", { autocomplete: "username", hint: "You will use this to log in." })}
${field("password", "Password", "samplepass1", { type: "password", autocomplete: "new-password", hint: "At least 10 characters." })}
${field("invite", "Invite code", "OLD-CODE", { error: "This invite code does not work. Ask your admin for the current one." })}
<p class="small"><b>Your admin can see your attendance.</b> That includes punch times, late minutes and leave.</p>
<button class="button button--wide" type="button">Create account</button>
</form>`);

const recovery = auth(`
<div><h1>Save your recovery code</h1><p class="soft">If you forget your password, this code is the only way to set a new one yourself.</p></div>
<p class="recovery">K7QM-3XTB<br>9WHD-R4NP</p>
<button class="button button--quiet button--wide" type="button">${icon("copy", 20)}Copy code</button>
<div class="notice">${icon("alert", 22)}<b>We show this code only once</b><p class="small">Keep it in your password manager or write it down.</p></div>
${checkbox("I have saved my recovery code")}
<button class="button button--wide" type="button" disabled>Continue</button>`);

const login = auth(`
<div style="padding-top:48px"><h1>Log in</h1><p class="soft">New here? <a href="sign-up.html"><b>Create an account</b></a></p></div>
<form>
${field("username", "Username", "nila.varma", { autocomplete: "username" })}
${field("password", "Password", "samplepass1", { type: "password", autocomplete: "current-password", error: "The username or password is wrong. Check both and try again." })}
<button class="button button--wide" type="button">Log in</button>
<a class="text-button" style="justify-self:center" href="forgot-password.html">Forgot password?</a>
</form>`);

const forgot = `${back("login.html", "Set a new password")}<main><p class="soft">Use the recovery code you saved when you signed up.</p>
<form class="actions" style="gap:16px">
${field("username", "Username", "nila.varma", { autocomplete: "username" })}
${field("code", "Recovery code", "K7QM-3XTB-9WHD-R4NP", { hint: "It works once. You get a new code after this." })}
${field("password", "New password", "samplepass2", { type: "password", autocomplete: "new-password", hint: "At least 10 characters." })}
<button class="button button--wide" type="button">Set new password</button>
</form>
<p class="small soft">Lost the code too? Ask your admin to reset your password.</p></main>`;

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const shifts = () =>
  `<ul class="list">${DAYS.map((day, i) => {
    const off = i > 4;
    const times = off
      ? '<span class="off-label">Week off</span>'
      : `<input class="input" type="time" value="09:30" aria-label="${day} start"><input class="input" type="time" value="18:30" aria-label="${day} end">`;
    return `<li class="shift"><b>${day.slice(0, 3)}</b>${times}<label class="check"><input type="checkbox"${off ? " checked" : ""} aria-label="${day} is a week off">Off</label></li>`;
  }).join("")}</ul>`;
const limitStepper = (value) =>
  `<div class="stepper"><button class="button button--quiet" type="button" aria-label="5 minutes less">−</button><input class="input" inputmode="numeric" aria-label="Late minutes allowed each month" value="${value}"><button class="button button--quiet" type="button" aria-label="5 minutes more">+</button></div>`;

const setup = `${statusbar("9:12")}<main><div><h1>Set your work week</h1><p class="soft">You can change this later in Settings.</p></div>
<section><div class="row"><h2>Shift times</h2><button class="text-button" type="button">Copy Monday to all</button></div>${shifts()}
<p class="hint">For a night shift, set an end time that is earlier than the start.</p></section>
<section class="row"><div><h2>Monthly late limit</h2><p class="hint">Minutes you can be late</p></div>${limitStepper(120)}</section>
<button class="button button--wide" type="button">Save and start</button></main>`;

const home = ({ time, date, month, state = "", safe, dl, notice = "", button, cuts }) => `
<header class="month ${state}">${statusbar(time)}<div class="month__body">
<p class="month__date">${date}</p>
<h1 class="month__number"><strong>${month.left}</strong><span>late minutes<br>left in June</span></h1>
${minuteBar(month)}
<div class="month__facts"><p>Used<strong>${month.counted} of ${month.limit} min</strong></p><p>${safe[0]}<strong>${safe[1]}</strong></p></div>
</div></header>
<main>${notice}
<section class="today"><div class="today__head"><h2>Today</h2><p class="soft">Shift 9:30 am – 6:30 pm</p></div>
<dl><div><dt>Punch in</dt><dd>${dl[0]}</dd></div><div><dt>Punch out</dt><dd>${dl[1]}</dd></div><div><dt>Late</dt><dd>${dl[2]}</dd></div></dl></section>
<div class="actions">${button}</div>
<p class="row"><span class="soft">Half-day cuts in June</span><b>${cuts}</b></p></main>${tabs("Home")}`;

const leaveLink =
  '<a class="button button--quiet button--wide" href="mark-leave.html">Mark leave</a>';
const none = '<span aria-label="Not yet">–</span>';

const homeBefore = home({
  time: "9:12",
  date: "Wednesday, 17 June",
  month: totals(lateBeforeToday),
  safe: ["Safe to arrive by", "10:43 am"],
  notice: `<div class="notice">${icon("alert", 22)}<b>Tuesday has no punch-out</b><a class="text-button" style="min-height:32px" href="day-details.html">Add punch-out</a></div>`,
  dl: [none, none, none],
  button: `<button class="button button--punch" type="button">Punch in</button>${leaveLink}`,
  cuts: "None",
});
const homeAfter = home({
  time: "9:41",
  date: "Wednesday, 17 June",
  month: totals(nila.late),
  safe: ["Tomorrow, safe to arrive by", "10:32 am"],
  dl: ["9:41 am", none, "11 min"],
  button: `<button class="button button--punch" type="button">Punch out</button><div class="two"><button class="button button--quiet" type="button">${icon("edit", 20)}Edit punch</button><button class="button button--quiet" type="button">Undo punch in</button></div>${leaveLink}`,
  cuts: "None",
});
const homeOver = home({
  time: "9:55",
  date: "Wednesday, 24 June",
  month: totals({ 2: 40, 8: 30, 12: 50, 24: 25 }),
  state: "month--over",
  safe: ["Tomorrow, safe to arrive by", "9:55 am"],
  notice: `<div class="notice notice--cut">${icon("alert", 22)}<b>Friday 12 June is now a half-day cut</b><p class="small">You reached 145 min and the limit is 120. Your largest late day, 50 min, was taken out.</p></div>`,
  dl: ["9:55 am", none, "25 min"],
  button: `<button class="button button--punch" type="button">Punch out</button><div class="two"><button class="button button--quiet" type="button">${icon("edit", 20)}Edit punch</button><button class="button button--quiet" type="button">Undo punch in</button></div>${leaveLink}`,
  cuts: "1",
});

const leave = `<div inert>${homeBefore}</div><div class="sheet-wrap"><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="leave-title">
<h1 id="leave-title">Mark leave</h1>
${choices("date", "Which day?", ["Today", "Tomorrow", "Other date"], 1)}
${choices("part", "How much of it?", ["Full day", "First half", "Second half"], 1)}
<p class="sum">Thursday, 18 June. Your day starts at 2:00 pm, so late minutes count from then.</p>
<div class="actions"><button class="button button--wide" type="button">Mark leave</button><a class="button button--quiet button--wide" href="home-before.html">Close</a></div></section></div>`;

const calendarScreen = `${statusbar("9:41")}<header class="topbar"><h1>Calendar</h1></header><main>${monthPicker("June 2026")}
${calendar(nila.records, { today: 17, edited: [10, 12] })}
<p class="small soft">A dot in the corner means the day was edited later. Tap a day to see or change it.</p>${legend()}</main>${tabs("Calendar")}`;

const day = `${back("calendar.html", "Friday, 12 June")}<main>
<div class="row">${tag("late", "Late by 25 min")}<span class="soft">Shift 9:30 am – 6:30 pm</span></div>
<form class="actions" style="gap:20px"><div class="two">${field("in", "Punch in", "09:55", { type: "time" })}${field("out", "Punch out", "18:36", { type: "time" })}</div>
${select("leave", "Leave", ["No leave", "Full day", "First half", "Second half"])}
<dl class="sum"><div class="row"><dt>Late</dt><dd class="strong">25 min</dd></div><div class="row"><dt>Left early</dt><dd class="strong">0 min</dd></div><div class="row"><dt>Late minutes left in June</dt><dd class="strong">62 min</dd></div></dl>
<button class="button button--wide" type="button">Save changes</button>
<button class="button button--danger button--wide" type="button">Clear this day</button></form>
<p class="small soft">Edited on 13 June at 10:05 am.</p></main>${tabs("Calendar")}`;

const MAY_LATE = { 5: 40, 14: 50, 20: 30, 27: 25 };
const mayDays = Array.from({ length: 31 }, (_, i) => {
  const date = 31 - i;
  const name = weekday(date + 4); // 1 May 2026 is a Friday
  if (name === "Sat" || name === "Sun") return [name, date, "", "off", "Week off"];
  if (date === 26) return [name, date, "", "leave", "Leave"];
  const late = MAY_LATE[date];
  const times = `${clock(late ? 570 + late : 570 - (date % 9))} – ${clock(1110 + ((date * 3) % 14))}`;
  if (date === 14) return [name, date, times, "cut", "50 min, cut"];
  return late
    ? [name, date, times, "late", `${late} min`]
    : [name, date, times, "ontime", "On time"];
});
const reports = `${statusbar("9:41")}<header class="topbar"><h1>Reports</h1><button class="button button--quiet" style="min-height:44px;padding:0 14px" type="button">${icon("download", 20)}Excel</button></header><main>
${choices("range", "Show", ["By month", "Custom dates"])}${monthPicker("May 2026")}
<dl class="totals"><div><dt>Late min</dt><dd>95</dd></div><div><dt>Late days</dt><dd>4</dd></div><div><dt>Leave days</dt><dd>1</dd></div><div><dt>Cuts</dt><dd class="over">1</dd></div></dl>
<div class="notice notice--cut">${icon("alert", 22)}<b>Why Thursday 14 May was cut</b><p class="small">Late minutes reached 145 and the limit is 120. This was the largest late day, 50 min. Without it the total is 95.</p></div>
<div class="row" style="align-items:end"><div style="flex:1">${select("sort", "Sort by", ["Newest first", "Oldest first", "Most late first"])}</div>${checkbox("Late days only")}</div>
<ul class="list list--days">${mayDays.map(([name, date, times, status, label]) => `<li><p class="date">${date}<small>${name}</small></p><p>${times || '<span class="soft">No punches</span>'}</p>${tag(status, label)}</li>`).join("")}</ul></main>${tabs("Reports")}`;

const link = (label) => `<a class="link-row" href="#">${label}${icon("next", 20)}</a>`;
const settings = `${statusbar("9:41")}<header class="topbar"><h1>Settings</h1></header><main style="gap:20px">
<section class="settings"><h2>Shift times</h2>${shifts()}<p class="hint">A change applies from today. Older reports stay the same.</p><button class="button button--wide" type="button">Save shift times</button></section>
<section class="settings"><div class="row"><div><h2>Monthly late limit</h2><p class="hint">Applies from June</p></div>${limitStepper(120)}</div></section>
<section class="settings"><h2>Special dates</h2><ul class="list"><li style="grid-template-columns:1fr auto"><b>Mon, 15 June</b>${tag("holiday", "Holiday")}</li><li style="grid-template-columns:1fr auto"><b>Fri, 26 June</b><span>9:30 am – 1:30 pm</span></li></ul><button class="button button--quiet button--wide" type="button">Add a holiday or different timing</button></section>
<section class="settings" style="gap:0"><h2>Account</h2><p class="soft">Nila Varma, nila.varma</p>${link("Change password")}${link("Get a new recovery code")}<a class="link-row over" href="login.html">Log out${icon("out", 20)}</a></section></main>${tabs("Settings")}`;

export const phoneScreens = [
  ["sign-up", "Sign up", signup],
  ["recovery-code", "Recovery code", recovery],
  ["login", "Log in", login],
  ["forgot-password", "Forgot password", forgot],
  ["setup", "First-time setup", setup],
  ["home-before", "Home, before punch-in", homeBefore],
  ["home-after", "Home, after punch-in", homeAfter],
  ["home-over", "Home, limit crossed", homeOver],
  ["mark-leave", "Mark leave", leave],
  ["calendar", "Calendar", calendarScreen],
  ["day-details", "Day details and edit", day],
  ["reports", "Reports", reports],
  ["settings", "Settings", settings],
].map(([id, title, body]) => ({
  id,
  title,
  body: `<div class="phone">${body}</div>`,
  kind: "phone",
}));
