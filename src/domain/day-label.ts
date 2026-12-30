import type { Day } from "./day";
import type { Leave } from "./schedule";

export const LEAVE_LABELS: Record<Leave, string> = {
  full: "Leave",
  first: "First-half leave",
  second: "Second-half leave",
};

/** The status of a day in words, the same on every page and in Excel. */
export function dayLabel(day: Day): string {
  switch (day.status) {
    case "none":
      return "No record";
    case "off":
      return "Week off";
    case "holiday":
      return "Holiday";
    case "upcoming":
      return "To come";
    case "not-started":
      return "Shift not started";
    case "not-in":
      return "Not punched in";
    case "missing":
      return day.in == null ? "No punches" : "No punch-out";
    case "leave":
      return LEAVE_LABELS[day.leave ?? "full"];
    case "late":
      return `${day.late} min late`;
    case "cut":
      return "Half-day cut";
    case "ontime":
      return day.shift ? "On time" : "Worked on a day off";
  }
}

/** The same, for tables where the late minutes have their own column. */
export function dayWord(day: Day): string {
  if (day.status === "leave" && day.leave === "full") return "On leave";
  if (day.status !== "late") return dayLabel(day);
  return day.leave ? `Late, ${LEAVE_LABELS[day.leave].toLowerCase()}` : "Late";
}
