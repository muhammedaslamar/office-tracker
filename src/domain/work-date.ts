import { addDays, type IsoDate } from "./calendar-date";
import type { Now, Person } from "./day";
import { type LocalMoment, type Minutes, MINUTES_IN_DAY, toLocal } from "./local-time";
import { openUntil } from "./punch-times";
import { shiftOn } from "./schedule";

/** People can punch in this early. A shift just after midnight can be reached on the evening before. */
const EARLY_PUNCH_IN = 2 * 60;

/**
 * The work date a punch belongs to at this moment.
 * A night shift belongs to the date it starts on, so at 2 am the work date can be yesterday.
 */
export function findWorkDate(person: Person, { date, minutes }: LocalMoment): Now {
  const yesterday = addDays(date, -1);
  const sinceYesterday = minutes + MINUTES_IN_DAY;
  if (isOnDay(person, yesterday, sinceYesterday))
    return { today: yesterday, minutes: sinceYesterday };

  const untilTomorrow = minutes - MINUTES_IN_DAY;
  if (!isOnDay(person, date, minutes) && minutes >= nextPunchIn(person, date))
    return { today: addDays(date, 1), minutes: untilTomorrow };

  return { today: date, minutes };
}

/** The work date of a person at a moment, on the clock of their own time zone. */
export const workDateAt = (person: Person & { timeZone: string }, time: Date): Now =>
  findWorkDate(person, toLocal(time, person.timeZone));

/** The shift of this date is still running, or its punch-out is still expected. */
function isOnDay(person: Person, date: IsoDate, minutes: Minutes): boolean {
  const entry = person.entries[date];
  const shift = shiftOn(person.schedule, date);
  const isRunning = shift != null && minutes < shift.end;
  if (entry?.in != null && entry.out == null)
    return isRunning || minutes <= Math.min(openUntil(shift, entry.in), nextPunchIn(person, date));
  if (entry?.leave === "full" || (date < person.joined && !entry)) return false;
  return isRunning;
}

/** When the punch-in of the next day can start, counted on this date. */
function nextPunchIn(person: Person, date: IsoDate): Minutes {
  const next = shiftOn(person.schedule, addDays(date, 1));
  return next ? next.start + MINUTES_IN_DAY - EARLY_PUNCH_IN : Infinity;
}

/** The first date that a new shift or limit can count for. It never changes a night that has started. */
export function firstOpenDate({ today, minutes }: Now): IsoDate {
  return addDays(today, Math.max(0, Math.floor(minutes / MINUTES_IN_DAY)));
}
