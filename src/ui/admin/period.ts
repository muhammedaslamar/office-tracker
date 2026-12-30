import {
  firstDayOf,
  type IsoDate,
  isIsoDate,
  isIsoMonth,
  type IsoMonth,
  lastDayOf,
  monthOf,
} from "@/domain/calendar-date";
import { formatMonth } from "@/domain/format";
import { rangeName, type Range } from "@/application/workbook";

/** One whole month, or custom dates. */
export interface Period extends Range {
  month: IsoMonth | null;
}

export const monthPeriod = (month: IsoMonth): Period => ({
  month,
  from: firstDayOf(month),
  to: lastDayOf(month),
});

export const periodName = (period: Period) =>
  period.month ? formatMonth(period.month) : rangeName(period);

/** The period in the address of a page, so that a link or Back shows the same days again. */
export const periodQuery = ({ month, from, to }: Period) =>
  month ? `?month=${month}` : `?from=${from}&to=${to}`;

export const hasManyYears = ({ from, to }: Range) => from.slice(0, 4) !== to.slice(0, 4);

/**
 * Reads the address. Anything that is wrong becomes the current month. Custom dates stay between the first
 * date with attendance and today, which can be yesterday for a person on a night shift.
 */
export function readPeriod(
  { month, from, to }: Record<string, string | string[] | undefined>,
  today: IsoDate,
  first: IsoDate = "2000-01-01",
): Period {
  const thisMonth = monthOf(today);
  if (
    typeof month === "string" &&
    isIsoMonth(month) &&
    month >= monthOf(first) &&
    month <= thisMonth
  )
    return monthPeriod(month);
  if (typeof from === "string" && typeof to === "string" && isIsoDate(from) && isIsoDate(to)) {
    const range = { from: from < first ? first : from, to: to > today ? today : to };
    if (range.from <= range.to) return { month: null, ...range };
  }
  return monthPeriod(thisMonth);
}
