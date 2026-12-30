import { describe, expect, it } from "vitest";
import { findSafeArrival } from "./safe-arrival";
import { at, lateBy, now, person } from "./testing";

describe("safe arrival", () => {
  const entries = lateBy({
    "2026-06-02": 4,
    "2026-06-04": 2,
    "2026-06-08": 9,
    "2026-06-10": 7,
    "2026-06-12": 25,
  });

  it("is the shift start plus the minutes left", () => {
    expect(findSafeArrival(person({ entries }), now("2026-06-17"))).toEqual({
      date: "2026-06-17",
      time: at("10:43"),
      left: 73,
    });
  });

  it("is the next working day after a punch-in", () => {
    const punched = { ...entries, "2026-06-19": { in: at("9:41") } };
    expect(findSafeArrival(person({ entries: punched }), now("2026-06-19", "9:41"))).toMatchObject({
      date: "2026-06-22",
      left: 62,
    });
  });

  it("starts from a full limit in a new month", () => {
    const punched = { ...entries, "2026-06-30": { in: at("9:30") } };
    expect(findSafeArrival(person({ entries: punched }), now("2026-06-30", "9:30"))).toMatchObject({
      date: "2026-07-01",
      left: 120,
    });
  });

  it("skips leave and holidays, and follows half-day leave", () => {
    const me = person({
      entries: { "2026-06-17": { leave: "full" }, "2026-06-19": { leave: "first" } },
      specialDays: { "2026-06-18": { kind: "holiday", name: "Holiday" } },
    });
    expect(findSafeArrival(me, now("2026-06-17"))).toMatchObject({
      date: "2026-06-19",
      time: at("16:00"),
    });
  });

  it("is the shift start when nothing is left", () => {
    const me = person({ entries: lateBy({ "2026-06-02": 120 }) });
    expect(findSafeArrival(me, now("2026-06-17"))).toMatchObject({ time: at("9:30"), left: 0 });
  });

  it("is unknown without working days", () => {
    const me = person();
    me.schedule.shifts[0].week = {
      mon: null,
      tue: null,
      wed: null,
      thu: null,
      fri: null,
      sat: null,
      sun: null,
    };
    expect(findSafeArrival(me, now("2026-06-17"))).toBeNull();
  });
});
