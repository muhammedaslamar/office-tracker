import { icon, logo } from "./icons.mjs";
import { calendar, checkbox, minuteBar, select, tag } from "./parts.mjs";
import { TODAY, users } from "./sample-data.mjs";

const MENU = [
  ["admin-today", "clock", "Today"],
  ["admin-attendance", "list", "Attendance"],
  ["admin-summary", "bars", "Monthly summary"],
  ["admin-users", "users", "Users"],
];
const shell = (
  current,
  body,
) => `<div class="desk"><aside class="side"><p class="brand">${logo}Office Tracker</p>
<nav aria-label="Admin">${MENU.map(([file, image, label]) => `<a href="${file}.html"${label === current ? ' aria-current="page"' : ""}>${icon(image, 21)}${label}</a>`).join("")}</nav>
<footer><p class="small soft">Logged in as<br><b>Sample Admin</b></p><button type="button">${icon("out", 21)}Log out</button></footer></aside><main>${body}</main></div>`;

const excel = (label) =>
  `<button class="button" type="button">${icon("download", 20)}${label}</button>`;
const search = (label) =>
  `<div class="field field--search"><label for="search">${label}</label><input class="input" id="search" type="search" placeholder="Name or username"></div>`;
const table = (heads, rows) =>
  `<table><thead><tr>${heads.map((h) => (h.startsWith("#") ? `<th class="num" scope="col">${h.slice(1)}</th>` : `<th scope="col">${h}</th>`)).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.join("")}</tr>`).join("")}</tbody></table>`;
const td = (value, className = "") =>
  `<td${className ? ` class="${className}"` : ""}>${value || '<span class="soft">–</span>'}</td>`;
const person = (user) => td(`<a href="admin-user.html">${user.name}</a>`);
const minutes = (value) => td(value ? `${value} min` : "", "num");
const shift = (record) =>
  td(
    record.shift &&
      record.shift + (record.night ? ' <span class="soft small">next day</span>' : ""),
  );

const now = users.map((user) => ({ user, record: user.records[TODAY - 1] }));
const count = (test) => now.filter(({ record }) => test(record)).length;
const counts = [
  ["", "Everyone", now.length],
  ["is-ontime", "On time", count((r) => r.status === "ontime")],
  ["is-late", "Late", count((r) => r.status === "late")],
  ["is-leave", "On leave", count((r) => r.status === "leave")],
  ["is-missing", "Not punched in", count((r) => r.label === "Not punched in")],
  ["is-off", "Shift not started", count((r) => r.label === "Shift not started")],
];
const today = shell(
  "Today",
  `<header class="head"><div><h1>Wednesday, 17 June</h1><p class="soft">Updated at 11:20 am</p></div>${search("Find a person")}</header>
<div class="counts" role="group" aria-label="Filter by status">${counts.map(([style, label, n], i) => `<button type="button" class="${style}" aria-pressed="${i === 0}"><strong>${n}</strong>${label}</button>`).join("")}</div>
${table(
  [
    "Name",
    "Shift",
    "Punch in",
    "Punch out",
    "#Late today",
    "Status",
    "Late minutes in June",
    "#Left",
  ],
  now.map(({ user, record }) => [
    person(user),
    shift(record),
    td(record.in),
    td(record.out),
    minutes(record.late),
    td(tag(record.status, record.label)),
    td(minuteBar(user.month, true)),
    td(`${user.month.left} min`, "num"),
  ]),
)}`,
);

const recent = [17, 16].flatMap((day) =>
  users.map((user) => ({ user, record: user.records[day - 1] })),
);
const attendance = shell(
  "Attendance",
  `<header class="head"><div><h1>Attendance</h1><p class="soft">You can view attendance here. Only each person can change their own.</p></div>${excel("Download Excel")}</header>
<div class="filters">${select("range", "Dates", ["June 2026", "May 2026", "Custom dates"])}${select("user", "Person", ["Everyone", ...users.map((u) => u.name)])}${select("status", "Status", ["Any status", "Late", "Leave", "No punch-out", "Half-day cut"])}${search("Search")}<div class="push">${checkbox("Late days only")}</div></div>
${table(
  [
    '<button type="button">Date, newest first</button>',
    "Name",
    "Shift",
    "Punch in",
    "Punch out",
    '#<button type="button">Late</button>',
    "Status",
  ],
  recent
    .slice(0, 14)
    .map(({ user, record }) => [
      td(`${record.weekday}, ${record.day} June`),
      person(user),
      shift(record),
      td(record.in),
      td(record.out),
      minutes(record.late),
      td(tag(record.status, record.label)),
    ]),
)}
<div class="pages"><p class="soft">Records 1 to 14 of 204</p><div><button class="button button--quiet" type="button" disabled>Previous</button><button class="button button--quiet" type="button">Next</button></div></div>`,
);

const tally = (user, status) => user.records.filter((r) => r.status === status).length;
const summary = shell(
  "Monthly summary",
  `<header class="head"><h1>Monthly summary</h1><div class="filters">${select("month", "Month", ["June 2026", "May 2026", "April 2026"])}${search("Find a person")}${excel("Download Excel")}</div></header>
${table(
  [
    "Name",
    '<button type="button">Late minutes used</button>',
    "#Used",
    "#Limit",
    "#Left",
    "#Late days",
    "#Leave days",
    "#No punch-out",
    "Half-day cuts",
  ],
  users.map((user) => [
    person(user),
    td(minuteBar(user.month, true)),
    td(`${user.month.counted} min`, "num"),
    td(`${user.month.limit} min`, "num"),
    td(`${user.month.left} min`, "num"),
    td(String(user.month.days.length), "num"),
    td(String(tally(user, "leave")), "num"),
    td(String(user.records.filter((r) => r.label === "No punch-out").length), "num"),
    td(
      user.month.cuts.map((cut) => tag("cut", `${cut.day} June, ${cut.minutes} min`)).join(" ") ||
        "None",
    ),
  ]),
)}
<p class="soft small">Used minutes do not include days that became a half-day cut.</p>`,
);

const owen = users[1];
const cut = owen.month.cuts[0];
const userPage = shell(
  "Users",
  `<header class="head"><div><a class="small" href="admin-users.html">All users</a><h1>${owen.name}</h1><p class="soft">${owen.username}</p></div><div class="filters">${select("month", "Month", ["June 2026", "May 2026", "Custom dates"])}${excel("Download Excel")}</div></header>
<dl class="facts facts--over"><div><dt>${owen.month.counted} of ${owen.month.limit} late minutes used</dt><dd style="margin-top:10px">${minuteBar(owen.month)}</dd></div><div><dt>Minutes left</dt><dd>${owen.month.left}</dd></div><div><dt>Late days</dt><dd>${owen.month.days.length}</dd></div><div><dt>Leave days</dt><dd>${tally(owen, "leave")}</dd></div><div><dt>Half-day cuts</dt><dd>${owen.month.cuts.length}</dd></div></dl>
<div class="columns"><div class="stack"><h2>June 2026</h2>${calendar(owen.records, { today: TODAY, edited: [11] })}
<div class="notice notice--cut">${icon("alert", 22)}<b>Why Friday ${cut.day} June was cut</b><p class="small">Late minutes reached ${owen.month.reached} and the limit is ${owen.month.limit}. This was the largest late day, ${cut.minutes} min.</p></div>
<h2>Weekly shift</h2><table class="weekly"><tbody><tr><td>Monday to Friday</td><td class="num">9:30 am – 6:30 pm</td></tr><tr><td>Saturday and Sunday</td><td class="num">Week off</td></tr></tbody></table></div>
<div class="stack"><div class="row"><h2>Full report</h2>${checkbox("Late days only")}</div>${table(
    [
      '<button type="button">Date, newest first</button>',
      "Punch in",
      "Punch out",
      '#<button type="button">Late</button>',
      "Status",
    ],
    [...owen.records]
      .reverse()
      .map((r) => [
        td(`${r.weekday}, ${r.day} June`),
        td(r.in),
        td(r.out),
        minutes(r.late),
        td(tag(r.status, r.label)),
      ]),
  )}</div></div>`,
);

const disabled = "Ines Falk";
const usersPage = shell(
  "Users",
  `<header class="head"><h1>Users</h1>${search("Find a person")}</header>
<section class="invite"><div><h2>Invite code</h2><p class="soft">People need this code to create an account.</p></div><code>SAMPLE-CODE</code><div class="filters"><button class="button button--quiet" type="button">${icon("copy", 20)}Copy code</button><button class="button button--quiet" type="button">Change code</button></div></section>
${table(
  ["Name", "Username", "Joined", "Last punch", "Account", "Actions"],
  users.map((user, i) => {
    const off = user.name === disabled;
    const last = [...user.records].reverse().find((r) => r.in);
    return [
      person(user),
      td(user.username),
      td(`${3 + i} May 2026`),
      td(`${last.weekday}, ${last.day} June`),
      td(off ? tag("off", "Disabled") : tag("ontime", "Active")),
      td(
        `<button class="text-button" type="button">Reset password</button><button class="text-button" type="button">${off ? "Enable" : "Disable"}</button><button class="text-button over" type="button">Delete</button>`,
      ),
    ];
  }),
)}`,
);

export const desktopScreens = [
  ["admin-today", "Today", today],
  ["admin-attendance", "Attendance", attendance],
  ["admin-summary", "Monthly summary", summary],
  ["admin-user", "User page", userPage],
  ["admin-users", "Users", usersPage],
].map(([id, title, body]) => ({ id, title, body, kind: "desktop" }));
