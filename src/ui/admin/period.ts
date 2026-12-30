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

/** Reads the address. Anything that is wrong or in the future becomes the current month. */
export function readPeriod(
  { month, from, to }: Record<string, string | string[] | undefined>,
  today: IsoDate,
): Period {
  const thisMonth = monthOf(today);
  if (typeof month === "string" && isIsoMonth(month) && month >= "2000" && month <= thisMonth)
    return monthPeriod(month);
  const isDate = (value: unknown): value is IsoDate =>
    typeof value === "string" && isIsoDate(value) && value >= "2000";
  if (isDate(from) && isDate(to) && from <= to && to <= today) return { month: null, from, to };
  return monthPeriod(thisMonth);
}
