import { addDays, type IsoDate } from "@/domain/calendar-date";
import { firstDateOf, type Now, type Person } from "@/domain/day";
import { formatShortDate } from "@/domain/format";

/** Leave and special dates can be planned this far ahead. */
const DAYS_AHEAD = 731;

/** Why nothing can be saved for a date, if there is a reason. */
export function dateProblem(person: Person, { today }: Now, date: IsoDate): string | undefined {
  const first = firstDateOf(person);
  if (date < first)
    return `Your attendance starts on ${formatShortDate(first)}. Choose a later date.`;
  if (date > addDays(today, DAYS_AHEAD)) return "Choose a date in the next two years.";
}
