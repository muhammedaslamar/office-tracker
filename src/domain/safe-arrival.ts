import { addDays, type IsoDate, monthOf } from "./calendar-date";
import type { Now, Person } from "./day";
import type { Minutes } from "./local-time";
import { expectedTimes, limitFor, shiftOn } from "./schedule";
import { summarizeMonth } from "./summary";

const DAYS_TO_SEARCH = 60;

export interface SafeArrival {
  date: IsoDate;
  time: Minutes;
  /** The late minutes this arrival would use. */
  left: number;
}

/** The next working day without a punch, and the latest arrival on it that stays inside the limit. */
export function findSafeArrival(person: Person, now: Now): SafeArrival | null {
  for (let count = 0; count <= DAYS_TO_SEARCH; count += 1) {
    const date = addDays(now.today, count);
    const shift = shiftOn(person.schedule, date);
    const entry = person.entries[date];
    if (!shift || entry?.leave === "full" || entry?.in != null) continue;

    const month = monthOf(date);
    const left =
      month === monthOf(now.today)
        ? summarizeMonth(person, month, now).left
        : limitFor(person.schedule, month);
    return { date, time: expectedTimes(shift, entry?.leave).start + left, left };
  }
  return null;
}
