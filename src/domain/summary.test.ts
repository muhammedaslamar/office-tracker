import { describe, expect, it } from "vitest";
import { reportFor, summarizeMonth } from "./summary";
import { at, lateBy, NIGHT, now, OFFICE, person, weekOf } from "./testing";

const july = now("2026-07-20");

describe("month summary", () => {
  it("adds up the month and marks the cut day", () => {
    const entries = lateBy({
      "2026-06-02": 40,
      "2026-06-08": 30,
      "2026-06-12": 50,
      "2026-06-24": 25,
    });
    const summary = summarizeMonth(person({ entries }), "2026-06", now("2026-06-24", "19:00"));
    expect(summary).toMatchObject({ used: 95, left: 25, isLow: true, lateDays: 4 });
    expect(summary.days.find((day) => day.date === "2026-06-12")).toMatchObject({
      status: "cut",
      late: 50,
    });
  });

  it("starts again on the 1st", () => {
    const entries = lateBy({ "2026-06-30": 100, "2026-07-01": 90 });
    expect(summarizeMonth(person({ entries }), "2026-06", july).used).toBe(100);
    expect(summarizeMonth(person({ entries }), "2026-07", july)).toMatchObject({
      used: 90,
      cuts: [],
    });
  });

  it("keeps a night shift in the month it starts in", () => {
    const entries = { "2026-06-30": { in: at("24:15"), out: at("30:00") } };
    const me = person({ shift: NIGHT, entries });
    expect(summarizeMonth(me, "2026-06", july).used).toBe(0);
    expect(summarizeMonth(me, "2026-06", july).cuts).toHaveLength(1);
    expect(summarizeMonth(me, "2026-07", july).used).toBe(0);
  });

  it("counts half days of leave and missing punches", () => {
    const entries = {
      "2026-06-02": { leave: "full" as const },
      "2026-06-03": { leave: "first" as const, in: at("14:00"), out: at("18:30") },
      "2026-06-04": { in: at("9:30") },
    };
    const summary = summarizeMonth(
      person({ entries, joined: "2026-06-02" }),
      "2026-06",
      now("2026-06-05"),
    );
    expect(summary).toMatchObject({ leaveDays: 1.5, missingDays: 1 });
  });
});

it("does not count leave on a day that became a holiday", () => {
  const me = person({
    entries: { "2026-06-22": { leave: "full" } },
    specialDays: { "2026-06-22": { kind: "holiday", name: "Holiday" } },
  });
  expect(summarizeMonth(me, "2026-06", july).leaveDays).toBe(0);
});

describe("changes later", () => {
  it("of the shift leave earlier days as they were", () => {
    const me = person({ entries: lateBy({ "2026-06-09": 20, "2026-06-16": 20 }) });
    me.schedule.shifts.push({
      from: "2026-06-15",
      week: weekOf({ start: at("10:00"), end: OFFICE.end }),
    });
    const { days } = summarizeMonth(me, "2026-06", july);
    expect(days.find((day) => day.date === "2026-06-09")?.late).toBe(20);
    expect(days.find((day) => day.date === "2026-06-16")?.late).toBe(0);
  });

  it("of the limit leave earlier months as they were", () => {
    const me = person({ entries: lateBy({ "2026-06-09": 50, "2026-07-07": 50 }) });
    me.schedule.limits.push({ from: "2026-07", minutes: 40 });
    expect(summarizeMonth(me, "2026-06", july).cuts).toHaveLength(0);
    expect(summarizeMonth(me, "2026-07", july).cuts).toHaveLength(1);
  });
});

describe("report", () => {
  const entries = lateBy({ "2026-05-14": 50, "2026-05-20": 80, "2026-06-02": 4, "2026-06-12": 25 });

  it("shows only the chosen days, with cuts of the whole month", () => {
    const report = reportFor(person({ entries }), "2026-05-18", "2026-06-05", july);
    expect(report.days).toHaveLength(19);
    expect(report.cuts.map((cut) => cut.date)).toEqual(["2026-05-20"]);
    expect(report).toMatchObject({ used: 4, lateDays: 2 });
  });

  it("does not show a cut outside the range", () => {
    const report = reportFor(person({ entries }), "2026-05-10", "2026-05-15", july);
    expect(report).toMatchObject({ cuts: [], used: 50, lateDays: 1 });
  });
});
