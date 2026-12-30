import {
  type IsoDate,
  type IsoMonth,
  monthOf,
  type Weekday,
  WEEKDAYS,
  weekdayOf,
} from "./calendar-date";
import { type Minutes, MINUTES_IN_DAY } from "./local-time";
import { clockTime } from "./punch-times";
import type { Week } from "./schedule";

/** Words for dates and times. The app has one language, simple English. */
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
export const WEEKDAY_NAMES: Record<Weekday, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/** "9:41 am" */
export function formatTime(minutes: Minutes): string {
  const time = clockTime(minutes);
  const hour = Math.floor(time / 60);
  return `${hour % 12 || 12}:${String(time % 60).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`;
}

/** "June 2026" */
export function formatMonth(month: IsoMonth): string {
  return `${monthWord(month)} ${month.slice(0, 4)}`;
}

/** "June" */
export function monthWord(month: IsoMonth): string {
  return MONTH_NAMES[Number(month.slice(5)) - 1];
}

/** "12 June" */
export function formatShortDate(date: IsoDate): string {
  return `${Number(date.slice(8))} ${monthWord(monthOf(date))}`;
}

/** "12 June 2026" */
export function formatDateWithYear(date: IsoDate): string {
  return `${formatShortDate(date)} ${date.slice(0, 4)}`;
}

/** "Fri 12 June", or "Fri 12 June 2026" in a list of more than one year */
export function formatDate(date: IsoDate, withYear = false): string {
  const day = withYear ? formatDateWithYear(date) : formatShortDate(date);
  return `${WEEKDAY_NAMES[weekdayOf(date)].slice(0, 3)} ${day}`;
}

/** "Friday 12 June" */
export function formatLongDate(date: IsoDate): string {
  return `${WEEKDAY_NAMES[weekdayOf(date)]} ${formatShortDate(date)}`;
}

/** The value of a time input, "09:41". */
export function toTimeInput(minutes: Minutes | undefined): string {
  if (minutes == null) return "";
  const time = clockTime(minutes);
  return `${String(Math.floor(time / 60)).padStart(2, "0")}:${String(time % 60).padStart(2, "0")}`;
}

export function fromTimeInput(value: string): Minutes | undefined {
  if (!/^\d{2}:\d{2}/.test(value)) return undefined;
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
}

/** "2 h 5 min" */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const parts = [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`];
  return parts.filter(Boolean).join(" ");
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** Groups of days with the same times, such as "Mon to Fri" and "9:30 am to 6:30 pm". */
export function describeWeek(week: Week): { days: string; text: string }[] {
  const groups: { from: Weekday; to: Weekday; text: string }[] = [];
  for (const day of WEEKDAYS) {
    const shift = week[day];
    const nextDay = shift && shift.end > MINUTES_IN_DAY ? ", ends next day" : "";
    const text = shift
      ? `${formatTime(shift.start)} to ${formatTime(shift.end)}${nextDay}`
      : "Week off";
    const last = groups.at(-1);
    if (last?.text === text) last.to = day;
    else groups.push({ from: day, to: day, text });
  }
  return groups.map(({ from, to, text }) => {
    const [first, last] = [from, to].map((day) => WEEKDAY_NAMES[day].slice(0, 3));
    if (from === to) return { days: first, text };
    const isPair = WEEKDAYS.indexOf(to) - WEEKDAYS.indexOf(from) === 1;
    return { days: `${first} ${isPair ? "and" : "to"} ${last}`, text };
  });
}
