import { describe, expect, it } from "vitest";
import type { Entry } from "./day";
import { at, NIGHT, person } from "./testing";
import { findWorkDate } from "./work-date";

const find = (date: string, time: string, options: Parameters<typeof person>[0] = {}) => {
  const { today, minutes } = findWorkDate(person(options), { date, minutes: at(time) });
  return [today, minutes];
};
const night = (entry?: Entry) => ({
  shift: NIGHT,
  entries: entry ? { "2026-06-17": entry } : undefined,
});

describe("work date", () => {
  it("is the calendar date for a day shift", () => {
    expect(find("2026-06-18", "0:30")).toEqual(["2026-06-18", at("0:30")]);
    expect(find("2026-06-18", "23:30")).toEqual(["2026-06-18", at("23:30")]);
  });

  it("is yesterday while a night shift runs", () => {
    expect(find("2026-06-18", "2:00", night({ in: at("22:00") }))).toEqual([
      "2026-06-17",
      at("26:00"),
    ]);
    expect(find("2026-06-18", "0:30", night())).toEqual(["2026-06-17", at("24:30")]);
    expect(find("2026-07-01", "2:00", night())).toEqual(["2026-06-30", at("26:00")]);
  });

  it("moves on after the night shift", () => {
    const done = night({ in: at("22:00"), out: at("30:00") });
    expect(find("2026-06-18", "6:05", done)[0]).toBe("2026-06-18");
    expect(find("2026-06-18", "6:05", night())[0]).toBe("2026-06-18");
  });

  it("waits for a late punch-out, but not all day", () => {
    const open = night({ in: at("22:00") });
    expect(find("2026-06-18", "8:00", open)[0]).toBe("2026-06-17");
    expect(find("2026-06-18", "13:00", open)[0]).toBe("2026-06-18");
    const forgotten = { entries: { "2026-06-17": { in: at("9:30") } } };
    expect(find("2026-06-18", "0:20", forgotten)[0]).toBe("2026-06-17");
    expect(find("2026-06-18", "9:20", forgotten)[0]).toBe("2026-06-18");
  });

  it("does not go back to a day of leave, or before joining", () => {
    expect(find("2026-06-18", "2:00", night({ leave: "full" }))[0]).toBe("2026-06-18");
    expect(find("2026-06-18", "2:00", { ...night(), joined: "2026-06-18" })[0]).toBe("2026-06-18");
  });

  it("is tomorrow shortly before a shift that starts after midnight", () => {
    const shift = { start: at("0:30"), end: at("8:30") };
    expect(find("2026-06-17", "23:50", { shift })).toEqual(["2026-06-18", -10]);
    expect(find("2026-06-17", "21:00", { shift })[0]).toBe("2026-06-17");
  });

  it("keeps work that starts late on a day off together", () => {
    const entries = { "2026-06-20": { in: at("22:00") } };
    expect(find("2026-06-21", "6:00", { entries })).toEqual(["2026-06-20", at("30:00")]);
    expect(find("2026-06-21", "15:00", { entries })[0]).toBe("2026-06-21");
  });

  it("lets a forgotten punch-out go when the next shift comes", () => {
    const shift = { start: at("0:30"), end: at("8:30") };
    const entries = { "2026-06-17": { in: at("0:25") } };
    expect(find("2026-06-17", "23:50", { shift, entries })[0]).toBe("2026-06-18");

    const me = person(night({ in: at("22:00") }));
    me.schedule.specialDays["2026-06-18"] = { kind: "timing", start: at("9:30"), end: at("18:30") };
    const work = (time: string) =>
      findWorkDate(me, { date: "2026-06-18", minutes: at(time) }).today;
    expect(work("6:10")).toBe("2026-06-17");
    expect(work("9:25")).toBe("2026-06-18");
  });
});
