import { groupBy } from "@/domain/group-by";
import { addDays, type IsoDate, isIsoDate, weekStartOf } from "@/domain/calendar-date";
import type { Day } from "@/domain/day";
import { formatDate, formatShortDate } from "@/domain/format";
import type { Sort } from "../parts/table-head";

export type DaySort = Sort<"date" | "late">;
export const NEWEST_LAST: DaySort = { key: "date", direction: "ascending" };

export function changeDaySort(sort: DaySort, key: DaySort["key"]): DaySort {
  if (sort.key === key)
    return { key, direction: sort.direction === "ascending" ? "descending" : "ascending" };
  return { key, direction: key === "late" ? "descending" : "ascending" };
}

export interface Period {
  from: string;
  to: string;
}
/** While a year is being typed the date starts with 0. */
export const isWhole = (date: string) => isIsoDate(date) && date >= "1000";

/** What is wrong with typed dates, for the first field that needs a change. */
export function dateErrors(
  { from, to }: Period,
  first: IsoDate,
  last: IsoDate,
): { from?: string; to?: string } {
  const check = (date: string) => {
    if (!isWhole(date)) return "Enter the full date.";
    if (date < first || date > last)
      return `Choose a date from ${formatShortDate(first)} to ${formatShortDate(last)}.`;
  };
  if (check(from)) return { from: check(from) };
  if (check(to)) return { to: check(to) };
  if (from > to) return { to: `Must be on or after ${formatShortDate(from)}.` };
  return {};
}

export function sortDays(days: Day[], sort: DaySort): Day[] {
  const sign = sort.direction === "ascending" ? 1 : -1;
  return days.toSorted((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    return sort.key === "late" ? (a.late - b.late) * sign || byDate : byDate * sign;
  });
}

/** One day, or days in a row without a shift. */
export type Row = { day: Day; off?: undefined } | { off: Day[]; day?: undefined };

export interface Group {
  key: string;
  /** The dates of the week. A list that is sorted by late minutes has no weeks. */
  title?: string;
  late: number;
  cut: number;
  rows: Row[];
}

function toRows(days: Day[]): Row[] {
  const rows: Row[] = [];
  for (const day of days) {
    const last = rows.at(-1);
    if (day.status !== "off") rows.push({ day });
    else if (last?.off) last.off.push(day);
    else rows.push({ off: [day] });
  }
  return rows;
}

const lateSum = (days: Day[]) => days.reduce((sum, day) => sum + day.late, 0);

export function groupDays(days: Day[], sort: DaySort, period: Period): Group[] {
  if (sort.key === "late") {
    const rows = days.filter((day) => day.status !== "off").map((day) => ({ day }));
    return [{ key: "all", late: 0, cut: 0, rows }];
  }
  const weeks = groupBy(days, (day) => weekStartOf(day.date));
  return [...weeks].map(([monday, list]) => {
    const sunday = addDays(monday, 6);
    const from = monday < period.from ? period.from : monday;
    const to = sunday > period.to ? period.to : sunday;
    return {
      key: monday,
      title:
        from === to ? formatShortDate(from) : `${formatShortDate(from)} to ${formatShortDate(to)}`,
      late: lateSum(list),
      cut: lateSum(list.filter((day) => day.status === "cut")),
      rows: toRows(list),
    };
  });
}

/** "Sat 6 June and Sun 7 June" */
export function describeDates(days: Day[]): string {
  const names = days
    .map((day) => day.date)
    .sort()
    .map((date) => formatDate(date));
  return names.length > 2 ? `${names[0]} to ${names.at(-1)}` : names.join(" and ");
}
