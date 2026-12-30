import { describe, expect, it } from "vitest";
import { datesBetween } from "@/domain/calendar-date";
import { type Day, readDay } from "@/domain/day";
import { at, now, person } from "@/domain/testing";
import {
  changeDaySort,
  dateErrors,
  describeDates,
  groupDays,
  NEWEST_LAST,
  sortDays,
} from "./report-view";

const me = person({
  entries: {
    "2026-05-29": { in: at("9:50"), out: at("18:30") },
    "2026-06-02": { in: at("9:35"), out: at("18:30") },
  },
});
const period = { from: "2026-05-28", to: "2026-06-03" };
const days: Day[] = datesBetween(period.from, period.to).map((date) =>
  readDay(me, date, now("2026-06-17")),
);

describe("the days of a report", () => {
  it("are in weeks, with one row for a weekend", () => {
    const groups = groupDays(days, NEWEST_LAST, period);
    expect(groups.map((group) => group.title)).toEqual(["28 May to 31 May", "1 June to 3 June"]);
    expect(groups[0]).toMatchObject({ late: 20, cut: 0 });
    expect(describeDates(groups[0].rows.at(-1)?.off ?? [])).toBe("Sat 30 May and Sun 31 May");
  });

  it("sort by late minutes in one list without weekends", () => {
    const sort = changeDaySort(NEWEST_LAST, "late");
    expect(sort.direction).toBe("descending");
    const [group] = groupDays(sortDays(days, sort), sort, period);
    expect(group.rows.map((row) => row.day?.late)).toEqual([20, 5, 0, 0, 0]);
    expect(changeDaySort(sort, "late").direction).toBe("ascending");
  });
});

describe("typed dates", () => {
  const check = (from: string, to: string) => dateErrors({ from, to }, "2026-05-01", "2026-06-17");
  it("explain the first mistake", () => {
    expect(check("2026-05-02", "2026-06-02")).toEqual({});
    expect(check("0002-05-02", "2026-06-02").from).toBe("Enter the full date.");
    expect(check("2026-04-30", "2026-06-02").from).toBe("Choose a date from 1 May to 17 June.");
    expect(check("2026-05-02", "").to).toBe("Enter the full date.");
    expect(check("2026-06-02", "2026-05-02").to).toBe("Must be on or after 2 June.");
  });
});
