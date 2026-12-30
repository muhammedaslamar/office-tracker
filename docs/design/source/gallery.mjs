import { icon, logo } from "./icons.mjs";
import { field, legend, minuteBar } from "./parts.mjs";
import { totals } from "./sample-data.mjs";

const COLOURS = [
  ["--ink", "Ink", "Text and main buttons"],
  ["--ink-soft", "Soft ink", "Second-level text"],
  ["--ground", "Ground", "Quiet areas"],
  ["--state-good", "Good", "Plenty of minutes left"],
  ["--state-low", "Low", "A quarter or less left"],
  ["--state-over", "Over", "Limit crossed this month"],
];
const phoneFrame = ({ id, title }) =>
  `<figure><figcaption><a href="screens/${id}.html">${title}</a></figcaption><img class="shot shot--phone" src="screenshots/${id}.png" alt="${title} screen on a phone" loading="lazy"></figure>`;
const deskFrame = ({ id, title }) =>
  `<figure><figcaption><a href="screens/${id}.html">${title}</a></figcaption><img class="shot" src="screenshots/${id}.png" alt="${title} screen on a computer" loading="lazy"></figure>`;

export const gallery = (phone, desktop) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Office Tracker design</title>
<meta name="claude:search" content="Design preview for Office Tracker, an attendance web app. Shows 13 phone screens and 5 admin screens with made-up sample data, plus the colours, type and parts. Select a screen name to open that screen. Also known as a mock-up or design gallery.">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components.css">
<link rel="stylesheet" href="phone.css">
<link rel="stylesheet" href="gallery.css">
</head>
<body>
<main class="gallery">
<header><p class="brand">${logo}Office Tracker</p><h1>Design for approval</h1>
<p>Late minutes are a budget. The colour at the top of Home shows how the month is going, and the bar has one piece for each late day, so you can see which day costs the most. All names and times are made up. Select a screen name to open the full screen. Buttons do nothing yet, because this is only the design.</p>
<nav><a href="#phone">Phone screens</a><a href="#desktop">Admin screens</a><a href="#system">Colours and parts</a></nav></header>
<section id="phone"><h2>Phone, 390 px</h2><div class="phones">${phone.map(phoneFrame).join("")}</div></section>
<section id="desktop"><h2>Admin on a computer, 1440 px</h2><div class="desks">${desktop.map(deskFrame).join("")}</div></section>
<section id="system"><h2>Colours and parts</h2>
<ul class="swatches">${COLOURS.map(([token, name, use]) => `<li><i style="background:var(${token})"></i><b>${name}</b><span class="soft small">${use}</span></li>`).join("")}</ul>
<div class="demo"><h3>Day status</h3>${legend()}</div>
<div class="demo"><h3>Minute bar</h3><div class="states">${[
  ["month", { 2: 4, 4: 2, 8: 9, 10: 7, 12: 25 }],
  ["month month--low", { 2: 24, 4: 32, 8: 19, 10: 27 }],
  ["month month--over", { 2: 40, 8: 30, 12: 50, 24: 25 }],
]
  .map(
    ([style, late]) =>
      `<div class="${style}"><b>${totals(late).left} left</b>${minuteBar(totals(late))}</div>`,
  )
  .join("")}</div></div>
<div class="demo"><h3>Type</h3><p style="font:800 90px/1 var(--font-numbers)">73 min 9:41 am</p><p class="soft">Sofia Sans Extra Condensed for large numbers</p><h1>Set your work week</h1><p>Sofia Sans for everything else, from 14 to 33 px.</p></div>
<div class="demo"><h3>Buttons</h3><div class="legend"><button class="button">Save changes</button><button class="button button--quiet">Mark leave</button><button class="button button--danger">Clear this day</button><button class="button" disabled>Continue</button><button class="button" aria-busy="true">Saving</button><button class="text-button">Forgot password?</button><button class="icon-button" aria-label="Edit">${icon("edit")}</button></div></div>
<div class="demo"><h3>Fields</h3><div class="two">${field("ok", "Username", "nila.varma", { hint: "You will use this to log in." })}${field("bad", "Invite code", "SAMPLE", { error: "This invite code does not work. Ask your admin for the current one." })}</div></div>
<div class="demo"><h3>Empty list</h3><p><b>No punches in July yet</b></p><p class="soft">Your days appear here after your first punch-in.</p></div>
</section></main></body></html>
`;
