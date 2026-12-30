import { describe, expect, it } from "vitest";
import { firstDateOf, readDay } from "./day";
import { at, NIGHT, now, person } from "./testing";

const WEDNESDAY = "2026-06-17";
const later = now("2026-06-20");
const read = (options: Parameters<typeof person>[0], date = WEDNESDAY, moment = later) =>
  readDay(person(options), date, moment);
const worked = (start: string, end: string, extra = {}) => ({
  entries: { [WEDNESDAY]: { in: at(start), out: at(end), ...extra } },
});

describe("late minutes", () => {
  it("are the punch-in minus the shift start, with no free minutes", () => {
    expect(read(worked("9:31", "18:30"))).toMatchObject({ late: 1, status: "late" });
    expect(read(worked("9:30", "18:30"))).toMatchObject({ late: 0, status: "ontime" });
    expect(read(worked("9:05", "18:30"))).toMatchObject({ late: 0, status: "ontime" });
  });

  it("do not include leaving early", () => {
    expect(read(worked("9:30", "18:00"))).toMatchObject({ late: 0, early: 30, status: "ontime" });
  });

  it("count after midnight on a night shift", () => {
    const day = read({
      shift: NIGHT,
      entries: { [WEDNESDAY]: { in: at("24:20"), out: at("30:00") } },
    });
    expect(day).toMatchObject({ late: 140, status: "late" });
  });
});

describe("leave", () => {
  it("of a full day has no late minutes", () => {
    expect(read(worked("11:00", "18:30", { leave: "full" }))).toMatchObject({
      late: 0,
      status: "leave",
    });
  });

  it("in the first half counts from the middle of the shift", () => {
    expect(read(worked("14:00", "18:30", { leave: "first" }))).toMatchObject({
      late: 0,
      status: "leave",
    });
    expect(read(worked("14:12", "18:30", { leave: "first" }))).toMatchObject({
      late: 12,
      status: "late",
    });
  });

  it("in the second half ends in the middle of the shift", () => {
    expect(read(worked("9:40", "14:00", { leave: "second" }))).toMatchObject({
      late: 10,
      early: 0,
    });
  });

  it("in one half still needs a punch on a past day", () => {
    expect(read({ entries: { [WEDNESDAY]: { leave: "first" } } }).status).toBe("missing");
  });

  it("is shown before the day comes", () => {
    const entries = { "2026-06-22": { leave: "second" as const } };
    expect(read({ entries }, "2026-06-22").status).toBe("leave");
  });
});

describe("days without work", () => {
  it("have no late minutes, even with a punch", () => {
    const specialDays = { [WEDNESDAY]: { kind: "holiday" as const, name: "Holiday" } };
    expect(read({ ...worked("12:00", "15:00"), specialDays })).toMatchObject({
      late: 0,
      status: "holiday",
    });
    expect(read({ specialDays: { [WEDNESDAY]: { kind: "week-off" } } }).status).toBe("off");
    expect(read({}, "2026-06-14").status).toBe("off");
  });

  it("before joining have no record, unless something was entered", () => {
    expect(read({ joined: "2026-06-18" }).status).toBe("none");
    expect(firstDateOf(person({ joined: "2026-06-18" }))).toBe("2026-06-01");
    expect(read({ joined: "2026-06-18", ...worked("9:40", "18:30") }).late).toBe(10);
  });
});

describe("punches that are missing", () => {
  it("are a problem on past days", () => {
    expect(read({}).status).toBe("missing");
    expect(read({ entries: { [WEDNESDAY]: { in: at("9:45") } } })).toMatchObject({
      status: "missing",
      late: 15,
    });
  });

  it("are not a problem while the day is open", () => {
    const today = (time: string, entry = {}) =>
      read({ entries: { [WEDNESDAY]: entry } }, WEDNESDAY, now(WEDNESDAY, time)).status;
    expect(today("9:29")).toBe("not-started");
    expect(today("9:30")).toBe("not-in");
    expect(today("12:00", { in: at("9:20") })).toBe("ontime");
    expect(read({}, "2026-06-22").status).toBe("upcoming");
  });
});

describe("a special timing", () => {
  it("replaces the shift on one date only", () => {
    const specialDays = {
      [WEDNESDAY]: { kind: "timing" as const, start: at("11:00"), end: at("16:00") },
    };
    expect(read({ ...worked("11:05", "16:00"), specialDays }).late).toBe(5);
    const entries = { "2026-06-18": { in: at("11:05"), out: at("18:30") } };
    expect(read({ specialDays, entries }, "2026-06-18").late).toBe(95);
  });
});

describe("a disabled account", () => {
  const disabled = [{ from: "2026-06-15", until: "2026-06-18" }];

  it("collects no missing punches until it is enabled again", () => {
    expect(read({ disabled })).toMatchObject({ status: "none" });
    expect(read({ disabled }, "2026-06-12").status).toBe("missing");
    expect(read({ disabled }, "2026-06-18").status).toBe("missing");
  });

  it("counts leave only after it is enabled again", () => {
    const entries = { [WEDNESDAY]: { leave: "full" as const } };
    const still = [{ from: "2026-06-15", until: null }];
    expect(read({ disabled: still, entries }).leave).toBeUndefined();
    expect(read({ disabled, entries })).toMatchObject({ leave: "full", status: "leave" });
  });

  it("keeps the punches that were made", () => {
    expect(read({ disabled, ...worked("9:41", "18:30") })).toMatchObject({ late: 11 });
  });
});
