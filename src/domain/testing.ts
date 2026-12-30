import type { IsoDate } from "./calendar-date";
import type { Entry, Now, Person } from "./day";
import type { ShiftTimes, SpecialDay, Week } from "./schedule";

/** Builders for tests. Times are written as "9:30", and "30:00" is 6:00 am the next day. */
export const at = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

export const OFFICE: ShiftTimes = { start: at("9:30"), end: at("18:30") };
export const NIGHT: ShiftTimes = { start: at("22:00"), end: at("30:00") };

export const weekOf = (shift: ShiftTimes): Week => ({
  mon: shift,
  tue: shift,
  wed: shift,
  thu: shift,
  fri: shift,
  sat: null,
  sun: null,
});

export function person({
  shift = OFFICE,
  limit = 120,
  joined = "2026-01-01",
  disabled,
  specialDays = {},
  entries = {},
}: {
  shift?: ShiftTimes;
  limit?: number;
  joined?: IsoDate;
  disabled?: Person["disabled"];
  specialDays?: Record<IsoDate, SpecialDay>;
  entries?: Record<IsoDate, Entry>;
} = {}): Person {
  return {
    joined,
    disabled,
    schedule: {
      shifts: [{ from: joined, week: weekOf(shift) }],
      limits: [{ from: joined.slice(0, 7), minutes: limit }],
      specialDays,
    },
    entries,
  };
}

/** Entries that are this many minutes late, with a full day of work. */
export const lateBy = (late: Record<IsoDate, number>, shift = OFFICE): Record<IsoDate, Entry> =>
  Object.fromEntries(
    Object.entries(late).map(([date, minutes]) => [
      date,
      { in: shift.start + minutes, out: shift.end },
    ]),
  );

export const now = (today: IsoDate, time = "9:00"): Now => ({ today, minutes: at(time) });
