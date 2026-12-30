/** A date such as "2026-06-17", with no time and no time zone. */
export type IsoDate = string;
/** A calendar month such as "2026-06". */
export type IsoMonth = string;

export const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

const toUtc = (date: IsoDate) => new Date(`${date}T00:00:00Z`);
const toIso = (date: Date): IsoDate => date.toISOString().slice(0, 10);

export function isIsoDate(value: string): value is IsoDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUtc(value);
  return !Number.isNaN(date.getTime()) && toIso(date) === value;
}

export function isIsoMonth(value: string): value is IsoMonth {
  return /^\d{4}-\d{2}$/.test(value) && isIsoDate(`${value}-01`);
}

export function addDays(date: IsoDate, count: number): IsoDate {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + count);
  return toIso(result);
}

export function weekdayOf(date: IsoDate): Weekday {
  return WEEKDAYS[(toUtc(date).getUTCDay() + 6) % 7];
}

export function monthOf(date: IsoDate): IsoMonth {
  return date.slice(0, 7);
}

export function addMonths(month: IsoMonth, count: number): IsoMonth {
  const result = toUtc(`${month}-01`);
  result.setUTCMonth(result.getUTCMonth() + count);
  return monthOf(toIso(result));
}

export function firstDayOf(month: IsoMonth): IsoDate {
  return `${month}-01`;
}

export function lastDayOf(month: IsoMonth): IsoDate {
  return addDays(firstDayOf(addMonths(month, 1)), -1);
}

/** Every date from the first to the last, both included. */
export function datesBetween(from: IsoDate, to: IsoDate): IsoDate[] {
  const dates: IsoDate[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date);
  return dates;
}

export function datesIn(month: IsoMonth): IsoDate[] {
  return datesBetween(firstDayOf(month), lastDayOf(month));
}

export function monthsBetween(from: IsoMonth, to: IsoMonth): IsoMonth[] {
  const months: IsoMonth[] = [];
  for (let month = from; month <= to; month = addMonths(month, 1)) months.push(month);
  return months;
}

export function daysApart(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

/** The Monday of the week. */
export function weekStartOf(date: IsoDate): IsoDate {
  return addDays(date, -WEEKDAYS.indexOf(weekdayOf(date)));
}
