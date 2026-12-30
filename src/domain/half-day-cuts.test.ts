import { describe, expect, it } from "vitest";
import { findHalfDayCuts } from "./half-day-cuts";

const days = (...minutes: number[]) =>
  minutes.map((late, index) => ({ date: `2026-06-${String(index + 1).padStart(2, "0")}`, late }));
const result = (minutes: number[], limit: number) => {
  const { cuts, used } = findHalfDayCuts(days(...minutes), limit);
  return { cut: cuts.map((cut) => cut.minutes), used, left: limit - used };
};

describe("half-day cuts", () => {
  it("cut the largest late day when the total is above the limit", () => {
    expect(result([50, 40, 30, 25], 120)).toEqual({ cut: [50], used: 95, left: 25 });
    expect(result([4, 2, 9, 7, 25], 40)).toEqual({ cut: [25], used: 22, left: 18 });
  });

  it("do nothing below the limit", () => {
    expect(result([4, 2, 9, 7, 25], 120)).toEqual({ cut: [], used: 47, left: 73 });
  });

  it("do nothing when the total is equal to the limit", () => {
    expect(result([60, 60], 120)).toEqual({ cut: [], used: 120, left: 0 });
    expect(result([60, 61], 120)).toEqual({ cut: [61], used: 60, left: 60 });
  });

  it("go on with the next largest day until the rest fits", () => {
    expect(result([90, 80, 70, 10], 120)).toEqual({ cut: [90, 80], used: 80, left: 40 });
  });

  it("cut one day that is above the limit alone", () => {
    expect(result([150], 120)).toEqual({ cut: [150], used: 0, left: 120 });
  });

  it("take the earlier date when days are equally late", () => {
    const { cuts } = findHalfDayCuts(days(10, 60, 60).reverse(), 120);
    expect(cuts.map((cut) => cut.date)).toEqual(["2026-06-02"]);
  });

  it("explain each step", () => {
    const { cuts } = findHalfDayCuts(days(90, 80, 70, 10), 120);
    expect(cuts).toEqual([
      { date: "2026-06-01", minutes: 90, limit: 120, before: 250, after: 160, used: 80 },
      { date: "2026-06-02", minutes: 80, limit: 120, before: 160, after: 80, used: 80 },
    ]);
  });

  it("work without any late day", () => {
    expect(result([], 120)).toEqual({ cut: [], used: 0, left: 120 });
  });
});
