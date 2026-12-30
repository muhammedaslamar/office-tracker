import { icon } from "./icons.mjs";

export const tag = (status, label) => `<span class="tag is-${status}">${label}</span>`;

/** One piece per counted late day, then the minutes left. Cut days are not in the bar. */
export function minuteBar(month, small = false) {
  const counted = month.days.filter((day) => !month.cuts.includes(day));
  const pieces = counted
    .map((d) => `<i class="minutes__day" style="--m:${d.minutes}"></i>`)
    .join("");
  const left = month.left > 0 ? `<i class="minutes__left" style="--m:${month.left}"></i>` : "";
  return `<div class="minutes${small ? " minutes--small" : ""}" role="img" aria-label="${month.counted} of ${month.limit} late minutes used, ${month.left} left">${pieces}${left}</div>`;
}

const LABELS = {
  ontime: "On time",
  leave: "Leave",
  off: "Off",
  holiday: "Holiday",
  missing: "No out",
  cut: "Cut",
};

export function calendar(records, { today, edited = [], length = 30, offset = 0 }) {
  const heads = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const cells = Array.from({ length }, (_, i) => {
    const day = i + 1;
    const record = records[i];
    if (!record) return `<button class="day day--future" type="button">${day}</button>`;
    const label =
      record.status === "late" ? `${record.late} min` : (LABELS[record.status] ?? "Today");
    const classes = [
      `day is-${record.status}`,
      day === today && "day--today",
      edited.includes(day) && "day--edited",
    ];
    const note = edited.includes(day) ? ", edited later" : "";
    return `<button class="${classes.filter(Boolean).join(" ")}" type="button" aria-label="${day} June, ${record.label}${note}">${day}<span>${label}</span></button>`;
  });
  return `<div class="calendar">${heads.map((h) => `<div class="calendar__head">${h}</div>`).join("")}${"<div></div>".repeat(offset)}${cells.join("")}</div>`;
}

export const legend = () =>
  `<div class="legend">${tag("ontime", "On time")}${tag("late", "Late")}${tag("leave", "Leave")}${tag("off", "Week off")}${tag("holiday", "Holiday")}${tag("missing", "No punch-out")}${tag("cut", "Half-day cut")}</div>`;

export const monthPicker = (label) =>
  `<div class="monthpick"><button class="icon-button" type="button" aria-label="Previous month">${icon("back")}</button><h2>${label}</h2><button class="icon-button" type="button" aria-label="Next month">${icon("next")}</button></div>`;

export const field = (
  id,
  label,
  value = "",
  { type = "text", hint = "", error = "", autocomplete = "off" } = {},
) => {
  const described = hint || error ? ` aria-describedby="${id}-help"` : "";
  return `<div class="field${error ? " field--error" : ""}"><label for="${id}">${label}</label><input class="input" id="${id}" type="${type}" value="${value}" autocomplete="${autocomplete}"${described}${error ? ' aria-invalid="true"' : ""}>${error ? `<p class="error" id="${id}-help">${error}</p>` : hint ? `<p class="hint" id="${id}-help">${hint}</p>` : ""}</div>`;
};

export const select = (id, label, options) =>
  `<div class="field"><label for="${id}">${label}</label><select class="input" id="${id}">${options.map((o) => `<option>${o}</option>`).join("")}</select></div>`;

export const choices = (name, label, options, chosen = 0) =>
  `<fieldset class="field"><legend class="label" style="margin-bottom:6px;padding:0">${label}</legend><div class="choices">${options.map((o, i) => `<label class="choice"><input type="radio" name="${name}"${i === chosen ? " checked" : ""}>${o}</label>`).join("")}</div></fieldset>`;

export const checkbox = (label, checked = false) =>
  `<label class="check"><input type="checkbox"${checked ? " checked" : ""}>${label}</label>`;
