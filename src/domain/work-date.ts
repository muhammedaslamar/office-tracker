import { addDays } from "./calendar-date";
import type { Now, Person } from "./day";
import { type LocalMoment, MINUTES_IN_DAY } from "./local-time";
import { shiftOn } from "./schedule";

/** After the shift ends, an open punch-in still belongs to that day for this long. */
const LATE_PUNCH_OUT = 6 * 60;
/** A shift that starts just after midnight can be reached this early, on the evening before. */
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

  const tomorrow = addDays(date, 1);
  const untilTomorrow = minutes - MINUTES_IN_DAY;
  if (!isOnDay(person, date, minutes) && isAlmostDue(person, tomorrow, untilTomorrow))
    return { today: tomorrow, minutes: untilTomorrow };

  return { today: date, minutes };
}

/** The shift of this date is still running, or its punch-out is still expected. */
function isOnDay({ schedule, entries, joined }: Person, date: string, minutes: number): boolean {
  const entry = entries[date];
  const end = shiftOn(schedule, date)?.end ?? 0;
  const isOpen = entry?.in != null && entry.out == null;
  if (isOpen) return minutes <= Math.max(end, MINUTES_IN_DAY - LATE_PUNCH_OUT) + LATE_PUNCH_OUT;
  if (entry?.leave === "full" || (date < joined && !entry)) return false;
  return minutes < end;
}

function isAlmostDue({ schedule }: Person, date: string, minutes: number): boolean {
  const shift = shiftOn(schedule, date);
  return shift != null && shift.start - minutes <= EARLY_PUNCH_IN;
}
