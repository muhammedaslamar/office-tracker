import { addDays, daysApart, type IsoDate } from "./calendar-date";

/**
 * A clock time as minutes after midnight on the work date. 9:41 am is 581.
 * A night shift can end the next day, so 6:00 am the next day is 1800.
 */
export type Minutes = number;

export const MINUTES_IN_DAY = 1440;

export interface LocalMoment {
  date: IsoDate;
  minutes: Minutes;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

export function isTimeZone(value: string): boolean {
  try {
    formatterFor(value);
    return true;
  } catch {
    return false;
  }
}

/** The date and time on a wall clock in the time zone. Seconds are left out. */
export function toLocal(instant: Date, timeZone: string): LocalMoment {
  const parts: Record<string, string> = {};
  for (const { type, value } of formatterFor(timeZone).formatToParts(instant)) parts[type] = value;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** The time as minutes after midnight on a work date, which can be an earlier or a later date. */
export function minutesOn(workDate: IsoDate, instant: Date, timeZone: string): Minutes {
  const local = toLocal(instant, timeZone);
  return local.minutes + daysApart(workDate, local.date) * MINUTES_IN_DAY;
}

/**
 * The instant when a wall clock in the time zone shows this time.
 * When clocks go forward, a time that does not exist moves to the first one after it.
 */
export function toInstant(workDate: IsoDate, minutes: Minutes, timeZone: string): Date {
  const date = addDays(workDate, Math.floor(minutes / MINUTES_IN_DAY));
  const inDay = ((minutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;
  const asUtc = new Date(`${date}T00:00:00Z`).getTime() + inDay * 60_000;
  const offsetAt = (time: number) =>
    minutesOn(date, new Date(time), timeZone) * 60_000 -
    (time - new Date(`${date}T00:00:00Z`).getTime());
  const guess = asUtc - offsetAt(asUtc);
  const instant = asUtc - offsetAt(guess);
  const shown = minutesOn(date, new Date(instant), timeZone);
  return new Date(shown < inDay ? instant + (inDay - shown) * 60_000 : instant);
}
