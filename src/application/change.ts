import type { IsoDate } from "@/domain/calendar-date";
import type { Entry, Person } from "@/domain/day";
import type { LimitVersion, ShiftVersion, SpecialDay } from "@/domain/schedule";

/** Everything a user can change about their attendance. null removes it. */
export type Change =
  | { kind: "entry"; date: IsoDate; entry: Entry | null }
  | { kind: "special-day"; date: IsoDate; day: SpecialDay | null }
  | { kind: "shifts"; versions: ShiftVersion[] }
  | { kind: "limits"; versions: LimitVersion[] };

/** What a use case decides: a change to save, or a problem to show. */
export type Outcome = { change: Change; problem?: undefined } | { problem: string };

function withKey<T>(record: Record<string, T>, key: string, value: T | null): Record<string, T> {
  const next = { ...record };
  if (value === null) delete next[key];
  else next[key] = value;
  return next;
}

/** The person as they are after the change. The browser uses it too, to show a change at once. */
export function applyChange<T extends Person>(person: T, change: Change): T {
  const { schedule, entries } = person;
  switch (change.kind) {
    case "entry":
      return { ...person, entries: withKey(entries, change.date, change.entry) };
    case "special-day": {
      const specialDays = withKey(schedule.specialDays, change.date, change.day);
      return { ...person, schedule: { ...schedule, specialDays } };
    }
    case "shifts":
      return { ...person, schedule: { ...schedule, shifts: change.versions } };
    case "limits":
      return { ...person, schedule: { ...schedule, limits: change.versions } };
  }
}

/** The change that brings back the person as they are now. */
export function reverseOf({ entries, schedule }: Person, change: Change): Change {
  switch (change.kind) {
    case "entry":
      return { ...change, entry: entries[change.date] ?? null };
    case "special-day":
      return { ...change, day: schedule.specialDays[change.date] ?? null };
    case "shifts":
      return { ...change, versions: schedule.shifts };
    case "limits":
      return { ...change, versions: schedule.limits };
  }
}
