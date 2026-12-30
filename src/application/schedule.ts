import { type IsoDate, monthOf } from "@/domain/calendar-date";
import type { Now, Person } from "@/domain/day";
import { formatDate, formatShortDate } from "@/domain/format";
import type { SpecialDay, Week } from "@/domain/schedule";
import { firstOpenDate } from "@/domain/work-date";
import type { Outcome } from "./change";

/** Adds a version from a date. Older versions stay, so older reports stay the same. */
function addVersion<T extends { from: string }>(versions: T[], next: T): T[] {
  return [...versions.filter((version) => version.from < next.from), next];
}

export const NO_WORKING_DAY = "Turn on at least one working day.";
const hasWorkingDay = (week: Week) => Object.values(week).some(Boolean);

export function saveShift(person: Person, now: Now, week: Week): Outcome {
  if (!hasWorkingDay(week)) return { problem: NO_WORKING_DAY };
  const from = firstOpenDate(now);
  return {
    change: { kind: "shifts", versions: addVersion(person.schedule.shifts, { from, week }) },
  };
}

export function saveLimit(person: Person, now: Now, minutes: number): Outcome {
  const version = { from: monthOf(firstOpenDate(now)), minutes };
  return { change: { kind: "limits", versions: addVersion(person.schedule.limits, version) } };
}

export function addSpecialDay(person: Person, date: IsoDate, day: SpecialDay): Outcome {
  if (date < person.joined)
    return { problem: `You joined on ${formatShortDate(person.joined)}. Choose a later date.` };
  return { change: { kind: "special-day", date, day } };
}

export function removeSpecialDay(person: Person, date: IsoDate): Outcome {
  if (!person.schedule.specialDays[date])
    return { problem: `${formatDate(date)} is already removed.` };
  return { change: { kind: "special-day", date, day: null } };
}

/** First setup: the hours count from the day the person joined. */
export function firstShift(person: Person, week: Week): Outcome {
  if (!hasWorkingDay(week)) return { problem: NO_WORKING_DAY };
  return { change: { kind: "shifts", versions: [{ from: person.joined, week }] } };
}

export function firstLimit(person: Person, minutes: number): Outcome {
  return { change: { kind: "limits", versions: [{ from: monthOf(person.joined), minutes }] } };
}
