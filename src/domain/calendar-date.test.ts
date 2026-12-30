import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  datesIn,
  daysApart,
  isIsoDate,
  isIsoMonth,
  lastDayOf,
  monthsBetween,
  weekdayOf,
} from "./calendar-date";

describe("calendar dates", () => {
  it("moves across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });

  it("knows the weekday", () => {
    expect(weekdayOf("2026-06-15")).toBe("mon");
    expect(weekdayOf("2026-06-21")).toBe("sun");
  });

  it("lists the days of a month", () => {
    expect(datesIn("2026-06")).toHaveLength(30);
    expect(lastDayOf("2027-02")).toBe("2027-02-28");
    expect(monthsBetween("2026-11", "2027-02")).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ]);
  });

  it("counts the days between two dates", () => {
    expect(daysApart("2026-02-27", "2026-03-02")).toBe(3);
    expect(daysApart("2026-03-02", "2026-02-27")).toBe(-3);
  });

  it("refuses dates that do not exist", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("17/06/2026")).toBe(false);
    expect(isIsoMonth("2026-13")).toBe(false);
    expect(isIsoMonth("2026-12")).toBe(true);
  });
});
