import { firstDayOf, type IsoDate, monthOf } from "./calendar-date";
import type { Minutes } from "./local-time";
import { expectedTimes, type Leave, type Schedule, shiftOn, type ShiftTimes } from "./schedule";

/** What a person entered for one date. */
export interface Entry {
  in?: Minutes;
  out?: Minutes;
  leave?: Leave;
  /** The date of the last correction, when it was not made on the day itself. */
  edited?: IsoDate;
}

export interface Person {
  joined: IsoDate;
  schedule: Schedule;
  entries: Record<IsoDate, Entry>;
  /** Nobody waits for punches while the account is disabled. The day of `until` counts again. */
  disabled?: { from: IsoDate; until: IsoDate | null }[];
}

/**
 * The first date that can be filled in. It is the 1st of the month in which the person joined, because
 * the late minutes of that whole month count.
 */
export const firstDateOf = ({ joined }: Person): IsoDate => firstDayOf(monthOf(joined));

/** The current work date, and the time on it. */
export interface Now {
  today: IsoDate;
  minutes: Minutes;
}

export type DayStatus =
  | "none"
  | "off"
  | "holiday"
  | "upcoming"
  | "not-started"
  | "not-in"
  | "missing"
  | "ontime"
  | "late"
  | "leave"
  | "cut";

export interface Day extends Entry {
  date: IsoDate;
  shift: ShiftTimes | null;
  status: DayStatus;
  /** Whole minutes after the expected start. */
  late: number;
  /** Whole minutes before the expected end. Shown, but never counted as late. */
  early: number;
}

/** The time in which the account was disabled, if this day is inside it. */
const disabledPeriodOf = ({ disabled = [] }: Person, date: IsoDate) =>
  disabled.find(({ from, until }) => date >= from && (!until || date < until));

/** Works out one day, before half-day cuts are decided. */
export function readDay(person: Person, date: IsoDate, now: Now): Day {
  const entry = person.entries[date] ?? {};
  const shift = shiftOn(person.schedule, date);
  const special = person.schedule.specialDays[date];
  const day = { date, shift, late: 0, early: 0, ...entry };
  const hasPunch = entry.in != null;

  if (special?.kind === "holiday") return { ...day, status: "holiday" };
  /* Earlier days of the first month can be filled in, but nobody has to. */
  if (date < person.joined && !hasPunch && !entry.leave) return { ...day, status: "none" };
  const disabled = disabledPeriodOf(person, date);
  /* Planned leave does not count while the account is disabled. After it is enabled again, it does. */
  if (disabled && !hasPunch && !(disabled.until && entry.leave))
    return { ...day, leave: undefined, status: "none" };
  if (!shift) return { ...day, status: hasPunch ? workedStatus(day, now) : "off" };
  if (entry.leave === "full") return { ...day, status: "leave" };
  if (!hasPunch) return { ...day, status: statusWithoutPunch(day, shift, now) };

  const expected = expectedTimes(shift, entry.leave);
  day.late = Math.max(0, entry.in! - expected.start);
  day.early = entry.out == null ? 0 : Math.max(0, expected.end - entry.out);
  return { ...day, status: workedStatus(day, now) };
}

function statusWithoutPunch(
  { date, leave }: Omit<Day, "status">,
  shift: ShiftTimes,
  now: Now,
): DayStatus {
  if (date < now.today) return "missing";
  if (leave) return "leave";
  if (date > now.today) return "upcoming";
  return now.minutes < shift.start ? "not-started" : "not-in";
}

function workedStatus(day: Omit<Day, "status">, now: Now): DayStatus {
  if (day.out == null && day.date < now.today) return "missing";
  if (day.late > 0) return "late";
  return day.leave ? "leave" : "ontime";
}
