import { describe, expect, it } from "vitest";
import { at, lateBy, NIGHT, now, person, weekOf } from "@/domain/testing";
import { applyChange, type Change, type Outcome, reverseOf } from "./change";
import { addSpecialDay, firstShift, removeSpecialDay, saveLimit, saveShift } from "./schedule";

const today = now("2026-06-17");
function changeOf(outcome: Outcome): Change {
  if (outcome.problem !== undefined) throw new Error(outcome.problem);
  return outcome.change;
}

describe("schedule changes", () => {
  it("add a shift version from today, and replace one of the same day", () => {
    const once = applyChange(person(), changeOf(saveShift(person(), today, weekOf(NIGHT))));
    const twice = applyChange(
      once,
      changeOf(saveShift(once, today, weekOf({ start: at("8:00"), end: at("17:00") }))),
    );
    expect(twice.schedule.shifts.map((version) => version.from)).toEqual([
      "2026-01-01",
      "2026-06-17",
    ]);
    expect(twice.schedule.shifts[1].week.mon?.start).toBe(at("8:00"));
  });

  it("do not change a night shift that has started", () => {
    const night = person({ shift: NIGHT, entries: { "2026-06-16": { in: at("22:00") } } });
    const office = weekOf({ start: at("9:30"), end: at("18:30") });
    const change = changeOf(saveShift(night, now("2026-06-16", "26:00"), office));
    expect(change).toMatchObject({ versions: [{ from: "2026-01-01" }, { from: "2026-06-17" }] });
  });

  it("add a limit version from this month", () => {
    const change = changeOf(saveLimit(person(), today, 60));
    expect(change).toEqual({
      kind: "limits",
      versions: [
        { from: "2026-01", minutes: 120 },
        { from: "2026-06", minutes: 60 },
      ],
    });
  });

  it("need a working day and a date after joining", () => {
    const off = { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null };
    expect(saveShift(person(), today, off).problem).toBeTruthy();
    expect(addSpecialDay(person(), today, "2025-12-31", { kind: "week-off" }).problem).toBeTruthy();
    expect(addSpecialDay(person(), today, "2036-01-01", { kind: "week-off" }).problem).toBeTruthy();
    expect(removeSpecialDay(person(), "2026-06-18").problem).toBeTruthy();
  });

  it("use the first shift from the day of joining", () => {
    expect(changeOf(firstShift(person(), weekOf(NIGHT)))).toMatchObject({
      versions: [{ from: "2026-01-01" }],
    });
  });
});

describe("undo", () => {
  const me = person({
    entries: lateBy({ "2026-06-16": 12 }),
    specialDays: { "2026-06-18": { kind: "week-off" } },
  });
  const changes: Change[] = [
    { kind: "entry", date: "2026-06-16", entry: null },
    { kind: "entry", date: "2026-06-17", entry: { in: 600 } },
    { kind: "special-day", date: "2026-06-18", day: null },
    { kind: "special-day", date: "2026-06-19", day: { kind: "holiday", name: "Spring Day" } },
    changeOf(saveShift(me, today, weekOf(NIGHT))),
    changeOf(saveLimit(me, today, 60)),
  ];
  it.each(changes)("brings back everything after $kind", (change) => {
    const after = applyChange(me, change);
    expect(after).not.toEqual(me);
    expect(applyChange(after, reverseOf(me, change))).toEqual(me);
  });
});
