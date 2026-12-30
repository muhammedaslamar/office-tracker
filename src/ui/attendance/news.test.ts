import { describe, expect, it } from "vitest";
import type { Person } from "@/domain/day";
import { cutNews, lateNews } from "./news";

const shift = { start: 570, end: 1110 };
const person = (late: Record<string, number>): Person => ({
  joined: "2026-06-01",
  schedule: {
    shifts: [
      {
        from: "2026-06-01",
        week: { mon: shift, tue: shift, wed: shift, thu: shift, fri: shift, sat: null, sun: null },
      },
    ],
    limits: [{ from: "2026-06", minutes: 120 }],
    specialDays: {},
  },
  entries: Object.fromEntries(
    Object.entries(late).map(([date, minutes]) => [date, { in: 570 + minutes, out: 1110 }]),
  ),
});
const now = { today: "2026-06-17", minutes: 600 };

describe("news after a change", () => {
  it("tells about a new and a removed salary cut", () => {
    const [low, high] = [person({ "2026-06-02": 100 }), person({ "2026-06-02": 130 })];
    expect(cutNews(low, high, now)).toBe("Tue 2 June is now a half-day salary cut.");
    expect(cutNews(high, low, now)).toBe("Tue 2 June is no longer a salary cut.");
    expect(cutNews(low, low, now)).toBe("");
  });

  it("tells about late minutes of today", () => {
    const [onTime, late] = [person({ "2026-06-17": 0 }), person({ "2026-06-17": 12 })];
    expect(lateNews(onTime, late, now)).toBe("You are now 12 min late today.");
    expect(lateNews(late, onTime, now)).toBe("You are no longer late today.");
  });
});
