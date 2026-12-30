import { type IsoDate, type IsoMonth, type Weekday, weekdayOf } from "./calendar-date";
import type { Minutes } from "./local-time";

/** The end is above 1440 when the shift ends on the next day. */
export interface ShiftTimes {
  start: Minutes;
  end: Minutes;
}

/** null is a week-off. */
export type Week = Record<Weekday, ShiftTimes | null>;

export interface ShiftVersion {
  from: IsoDate;
  week: Week;
}

export interface LimitVersion {
  from: IsoMonth;
  minutes: number;
}

/** One date that differs from the weekly shift. */
export type SpecialDay =
  { kind: "holiday"; name: string } | { kind: "week-off" } | ({ kind: "timing" } & ShiftTimes);

export interface Schedule {
  /** Both lists are sorted from old to new and hold at least one version. */
  shifts: ShiftVersion[];
  limits: LimitVersion[];
  specialDays: Record<IsoDate, SpecialDay>;
}

export type Leave = "full" | "first" | "second";

export const DEFAULT_LIMIT = 120;
export const MAX_LIMIT = 600;

/** The version that was valid at a date, so that a change never touches old reports. */
function versionAt<T extends { from: string }>(versions: T[], key: string): T {
  return versions.findLast((version) => version.from <= key) ?? versions[0];
}

export function weekAt(schedule: Schedule, date: IsoDate): Week {
  return versionAt(schedule.shifts, date).week;
}

export function limitFor(schedule: Schedule, month: IsoMonth): number {
  return versionAt(schedule.limits, month).minutes;
}

/** The working times of a date, or null on a week-off or a holiday. */
export function shiftOn(schedule: Schedule, date: IsoDate): ShiftTimes | null {
  const special = schedule.specialDays[date];
  if (!special) return weekAt(schedule, date)[weekdayOf(date)];
  return special.kind === "timing" ? { start: special.start, end: special.end } : null;
}

/** Half-day leave moves the start or the end of the day to the middle of the shift. */
export function expectedTimes(shift: ShiftTimes, leave?: Leave): ShiftTimes {
  const middle = Math.floor((shift.start + shift.end) / 2);
  return {
    start: leave === "first" ? middle : shift.start,
    end: leave === "second" ? middle : shift.end,
  };
}

/** The hours a new person starts with. First setup asks for the real ones. */
const DEFAULT_SHIFT: ShiftTimes = { start: 9 * 60 + 30, end: 18 * 60 + 30 };
export const DEFAULT_WEEK: Week = {
  mon: DEFAULT_SHIFT,
  tue: DEFAULT_SHIFT,
  wed: DEFAULT_SHIFT,
  thu: DEFAULT_SHIFT,
  fri: DEFAULT_SHIFT,
  sat: null,
  sun: null,
};
