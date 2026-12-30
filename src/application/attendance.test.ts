import { describe, expect, it } from "vitest";
import type { Entry } from "@/domain/day";
import { at, NIGHT, now, person } from "@/domain/testing";
import { markLeave, punchIn, punchOut, removeLeave, saveDay } from "./attendance";
import type { Outcome } from "./change";

const TODAY = "2026-06-17";
const YESTERDAY = "2026-06-16";
const entryOf = (outcome: Outcome) =>
  outcome.problem === undefined && outcome.change.kind === "entry" ? outcome.change.entry : outcome;
const withToday = (entry: Entry) => person({ entries: { [TODAY]: entry } });

describe("punch in and out", () => {
  it("save the current minute", () => {
    expect(entryOf(punchIn(person(), now(TODAY, "9:41")))).toEqual({ in: at("9:41") });
    const me = withToday({ in: at("9:41"), leave: "second" });
    expect(entryOf(punchOut(me, now(TODAY, "14:02")))).toEqual({
      in: at("9:41"),
      out: at("14:02"),
      leave: "second",
    });
  });

  it("never replace a punch", () => {
    const done = withToday({ in: at("9:41"), out: at("18:30") });
    expect(punchIn(done, now(TODAY, "19:00")).problem).toMatch("already punched in at 9:41 am");
    expect(punchOut(done, now(TODAY, "19:00")).problem).toMatch("already punched out");
    expect(punchOut(person(), now(TODAY)).problem).toBe("Punch in first.");
    expect(punchOut(withToday({ in: at("9:41") }), now(TODAY, "9:41")).problem).toBeTruthy();
  });

  it("are closed on full-day leave", () => {
    expect(punchIn(withToday({ leave: "full" }), now(TODAY)).problem).toMatch("on leave");
  });
});

describe("saving a day", () => {
  it("marks past days as edited", () => {
    const input = { date: YESTERDAY, in: at("9:30"), out: at("18:30") };
    expect(entryOf(saveDay(person(), now(TODAY), input))).toEqual({
      in: at("9:30"),
      out: at("18:30"),
      edited: TODAY,
    });
    expect(entryOf(saveDay(person(), now(TODAY), { date: YESTERDAY }))).toEqual({ edited: TODAY });
  });

  it("refuses a day that another phone changed meanwhile", () => {
    const me = withToday({ in: at("9:30"), out: at("18:30") });
    const save = (was: Entry) =>
      saveDay(me, now(TODAY, "19:00"), { date: TODAY, in: at("9:35"), out: at("18:30"), was });
    expect(save({ in: at("9:30") }).problem).toMatch("changed on another device");
    expect(save({ in: at("9:30"), out: at("18:30") }).problem).toBeUndefined();
  });

  it("does not mark today", () => {
    const outcome = saveDay(person(), now(TODAY, "12:00"), { date: TODAY, in: at("9:20") });
    expect(entryOf(outcome)).toEqual({ in: at("9:20") });
    expect(entryOf(saveDay(withToday({ in: 5 }), now(TODAY), { date: TODAY }))).toBeNull();
  });

  it("refuses times that cannot be true", () => {
    const problem = (input: object, me = person()) =>
      saveDay(me, now(TODAY, "12:00"), { date: TODAY, ...input }).problem;
    expect(problem({ out: at("11:00") })).toBe("Add the punch-in time first.");
    expect(problem({ in: at("12:01") })).toBe("It is only 12:00 pm now.");
    expect(problem({ in: at("9:30"), out: at("9:30") })).toBe("Must be after 9:30 am.");
    expect(problem({ date: "2026-06-18", in: at("9:30") })).toBe("This day has not started yet.");
    expect(problem({ date: "2025-12-31", in: at("9:30") })).toMatch(
      "Your attendance starts on 1 January",
    );
    expect(problem({ date: "2026-06-14", leave: "full" })).toMatch("day off");
    expect(problem({ date: "2999-01-01", leave: "full" })).toBeTruthy();
  });

  it("knows the current time on yesterday's night shift", () => {
    const me = person({ shift: NIGHT });
    const moment = now(TODAY, "6:05");
    const input = { date: YESTERDAY, in: at("22:00") };
    expect(saveDay(me, moment, { ...input, out: at("6:00") }).problem).toBeUndefined();
    expect(saveDay(me, moment, { ...input, out: at("7:00") }).problem).toMatch("only 6:05 am");
  });

  it("removes punches on full-day leave", () => {
    const outcome = saveDay(person(), now(TODAY), { date: YESTERDAY, in: 600, leave: "full" });
    expect(entryOf(outcome)).toEqual({ leave: "full", edited: TODAY });
  });
});

describe("leave", () => {
  it("can be marked for today and later", () => {
    expect(entryOf(markLeave(person(), now(TODAY), "2026-06-22", "full"))).toEqual({
      leave: "full",
    });
    const me = withToday({ in: at("9:41") });
    expect(entryOf(markLeave(me, now(TODAY), TODAY, "second"))).toEqual({
      in: at("9:41"),
      leave: "second",
    });
  });

  it("does not remove a punch that this phone did not know about", () => {
    const me = withToday({ in: at("9:44") });
    const mark = (was: Entry) => markLeave(me, now(TODAY, "10:00"), TODAY, "full", was).problem;
    expect(mark({})).toMatch("changed on another device");
    expect(mark({ in: at("9:44") })).toBeUndefined();
  });

  it("is not needed on days off", () => {
    expect(markLeave(person(), now(TODAY), "2026-06-20", "full").problem).toMatch("week off");
    const specialDays = { "2026-06-18": { kind: "holiday" as const, name: "Spring Day" } };
    expect(markLeave(person({ specialDays }), now(TODAY), "2026-06-18", "full").problem).toMatch(
      "Spring Day",
    );
  });

  it("can be removed", () => {
    expect(entryOf(removeLeave(withToday({ leave: "full" }), now(TODAY), TODAY))).toBeNull();
    expect(removeLeave(person(), now(TODAY), TODAY).problem).toBeTruthy();
  });

  it("takes the earlier days of the month in which the person joined", () => {
    const me = person({ joined: "2026-06-16" });
    const save = (date: string) => saveDay(me, now("2026-06-17"), { date, in: at("9:50") });
    expect(save("2026-06-01").problem).toBeUndefined();
    expect(save("2026-05-29").problem).toMatch("Your attendance starts on 1 June");
  });
});
