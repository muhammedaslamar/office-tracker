import { describe, expect, it } from "vitest";
import { monthPeriod, periodName, periodQuery, readPeriod } from "./period";

const read = (query: string) =>
  readPeriod(Object.fromEntries(new URLSearchParams(query)), "2026-06-17");

describe("the period in an address", () => {
  it("comes back the same", () => {
    const custom = { month: null, from: "2026-05-25", to: "2026-06-12" };
    expect(read(periodQuery(custom))).toEqual(custom);
    expect(read("?month=2026-05")).toEqual(monthPeriod("2026-05"));
    expect(periodName(custom)).toBe("25 May to 12 June 2026");
    expect(periodName(monthPeriod("2026-05"))).toBe("May 2026");
  });

  it("is the current month when it is wrong", () => {
    for (const query of [
      "",
      "?month=2026-13",
      "?month=2026-07",
      "?month=0001-01",
      "?from=2026-06-12&to=2026-06-01",
      "?from=2026-06-12&to=2027-01-01",
      "?from=x&to=y",
    ])
      expect(read(query)).toEqual(monthPeriod("2026-06"));
  });
});
