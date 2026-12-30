import { datesIn, type IsoDate, type IsoMonth, monthOf, monthsBetween } from "./calendar-date";
import { type Day, type Now, type Person, readDay } from "./day";
import { findHalfDayCuts, type HalfDayCut } from "./half-day-cuts";
import { limitFor } from "./schedule";

export interface MonthSummary {
  month: IsoMonth;
  days: Day[];
  cuts: HalfDayCut[];
  limit: number;
  used: number;
  left: number;
  /** A quarter of the limit or less is left. */
  isLow: boolean;
  lateDays: number;
  leaveDays: number;
  /** Past days with a punch-in or a punch-out that is missing. */
  missingDays: number;
}

export interface Report {
  days: Day[];
  cuts: HalfDayCut[];
  /** Late minutes that count, without the days that were cut. */
  used: number;
  lateDays: number;
  leaveDays: number;
}

const LEAVE_SIZE = { full: 1, first: 0.5, second: 0.5 };

/** Leave days up to today. Planned leave counts when its day comes, as in the list of days. */
export function countLeave(days: Day[], today: IsoDate): number {
  /* A day that became a holiday or a week-off later needs no leave. */
  const size = ({ leave, shift }: Day) => (leave && shift ? LEAVE_SIZE[leave] : 0);
  return days.reduce((sum, day) => sum + (day.date <= today ? size(day) : 0), 0);
}

const countLate = (days: Day[]) => days.filter((day) => day.late > 0).length;

export function summarizeMonth(person: Person, month: IsoMonth, now: Now): MonthSummary {
  const limit = limitFor(person.schedule, month);
  const read = datesIn(month).map((date) => readDay(person, date, now));
  const { cuts, used } = findHalfDayCuts(read, limit);
  const cutDates = new Set(cuts.map((cut) => cut.date));
  const days = read.map((day): Day => (cutDates.has(day.date) ? { ...day, status: "cut" } : day));
  const left = limit - used;
  return {
    month,
    days,
    cuts,
    limit,
    used,
    left,
    isLow: left <= limit / 4,
    lateDays: countLate(days),
    leaveDays: countLeave(days, now.today),
    missingDays: read.filter((day) => day.status === "missing").length,
  };
}

/** Days of any range. Cuts still follow the limit of each whole calendar month. */
export function reportFor(person: Person, from: IsoDate, to: IsoDate, now: Now): Report {
  const isInside = ({ date }: { date: IsoDate }) => date >= from && date <= to;
  const months = monthsBetween(monthOf(from), monthOf(to)).map((month) =>
    summarizeMonth(person, month, now),
  );
  const days = months.flatMap((month) => month.days).filter(isInside);
  return {
    days,
    cuts: months.flatMap((month) => month.cuts).filter(isInside),
    used: days.reduce((sum, day) => sum + (day.status === "cut" ? 0 : day.late), 0),
    lateDays: countLate(days),
    leaveDays: countLeave(days, now.today),
  };
}
