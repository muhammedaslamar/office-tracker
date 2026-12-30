import type { IsoDate } from "./calendar-date";

export interface LateDay {
  date: IsoDate;
  late: number;
}

export interface HalfDayCut {
  date: IsoDate;
  /** The late minutes of the day that was cut. */
  minutes: number;
  limit: number;
  /** The total just before this cut, and just after it. */
  before: number;
  after: number;
  /** The late minutes that count in the month after all cuts. */
  used: number;
}

/**
 * While the total is above the limit, the largest late day becomes a half-day cut and leaves the total.
 * A total equal to the limit is allowed. When days are equally late, the earlier one is cut.
 */
export function findHalfDayCuts(days: LateDay[], limit: number) {
  const largestFirst = days
    .filter((day) => day.late > 0)
    .sort((a, b) => b.late - a.late || a.date.localeCompare(b.date));
  let used = largestFirst.reduce((sum, day) => sum + day.late, 0);

  const cuts: Omit<HalfDayCut, "used">[] = [];
  for (const day of largestFirst) {
    if (used <= limit) break;
    const before = used;
    used -= day.late;
    cuts.push({ date: day.date, minutes: day.late, limit, before, after: used });
  }
  return { used, cuts: cuts.map((cut): HalfDayCut => ({ ...cut, used })) };
}
