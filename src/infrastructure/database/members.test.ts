import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { markLeave, punchIn, punchOut, saveDay } from "@/application/attendance";
import type { Outcome } from "@/application/change";
import { addSpecialDay, saveLimit, saveShift } from "@/application/schedule";
import { at, NIGHT, weekOf } from "@/domain/testing";
import { createTestDatabase } from "../testing";
import { attendance } from "./schema";

let test: Awaited<ReturnType<typeof createTestDatabase>>;
beforeAll(async () => {
  test = await createTestDatabase();
});
afterAll(() => test.close());

const saved = (result: { changeId: string } | { problem: string }) => {
  if (!("changeId" in result)) throw new Error(result.problem);
  return result.changeId;
};

describe("members in the database", () => {
  it("start with office hours and a limit of 120", async () => {
    const id = await test.addPerson("elin");
    const me = await test.members.find(id);
    expect(me).toMatchObject({ username: "elin", joined: "2026-06-01", entries: {} });
    expect(me?.schedule.shifts[0].week.mon).toEqual({ start: at("9:30"), end: at("18:30") });
    expect(me?.schedule.limits).toEqual([{ from: "2026-06", minutes: 120 }]);
    expect(await test.members.find("nobody")).toBeNull();
  });

  it("save a punch in UTC and read it in the time zone of the person", async () => {
    const id = await test.addPerson("noor");
    saved(await test.members.change(id, punchIn));
    const rows = await test.db.select().from(attendance);
    expect(rows.find((row) => row.userId === id)?.punchIn?.toISOString()).toBe(
      "2026-06-17T05:41:00.000Z",
    );
    expect((await test.members.find(id))?.entries).toEqual({ "2026-06-17": { in: at("9:41") } });
  });

  it("save only one of two punches at the same moment", async () => {
    const id = await test.addPerson("twice");
    const results = await Promise.all([
      test.members.change(id, punchIn),
      test.members.change(id, punchIn),
    ]);
    expect(results.filter((result) => result.problem)).toHaveLength(1);
  });

  it("keep a night shift on the date it starts, over the end of a month", async () => {
    const id = await test.addPerson("omar", { joined: "2026-06-30" });
    test.setTime("2026-06-30T17:00:00Z");
    saved(await test.members.change(id, (me, now) => saveShift(me, now, weekOf(NIGHT))));
    test.setTime("2026-06-30T20:30:00Z");
    saved(await test.members.change(id, punchIn));
    test.setTime("2026-07-01T02:03:00Z");
    saved(await test.members.change(id, punchOut));
    expect((await test.members.find(id))?.entries).toEqual({
      "2026-06-30": { in: at("24:30"), out: at("30:03") },
    });
  });

  it("read every kind of change back", async () => {
    test.setTime("2026-06-17T05:41:20Z");
    const id = await test.addPerson("mara");
    const change = async (decide: (...args: Parameters<typeof punchIn>) => Outcome) =>
      saved(await test.members.change(id, decide));
    await change((me, now) => markLeave(me, now, "2026-06-22", "first"));
    await change((me, now) =>
      saveDay(me, now, { date: "2026-06-16", in: at("9:35"), out: at("18:30") }),
    );
    await change((me, now) =>
      addSpecialDay(me, now, "2026-06-18", { kind: "holiday", name: "Spring Day" }),
    );
    await change((me, now) => saveLimit(me, now, 60));
    const me = await test.members.find(id);
    expect(me?.entries).toEqual({
      "2026-06-16": { in: at("9:35"), out: at("18:30"), edited: "2026-06-17" },
      "2026-06-22": { leave: "first" },
    });
    expect(me?.schedule.specialDays).toEqual({
      "2026-06-18": { kind: "holiday", name: "Spring Day" },
    });
    expect(me?.schedule.limits).toEqual([{ from: "2026-06", minutes: 60 }]);
  });
});

describe("undo", () => {
  it("takes back the last change once, and only for its owner", async () => {
    test.setTime("2026-06-17T05:41:20Z");
    const id = await test.addPerson("undo");
    const other = await test.addPerson("other");
    const changeId = saved(await test.members.change(id, punchIn));
    expect((await test.members.undo(other, changeId)).problem).toBeTruthy();
    expect((await test.members.undo(id, changeId)).problem).toBeUndefined();
    expect((await test.members.find(id))?.entries).toEqual({});
    expect((await test.members.undo(id, changeId)).problem).toBeTruthy();
  });

  it("works only for the last change, and for five minutes", async () => {
    const id = await test.addPerson("late");
    const first = saved(await test.members.change(id, punchIn));
    test.setTime("2026-06-17T05:50:00Z");
    const second = saved(await test.members.change(id, punchOut));
    expect((await test.members.undo(id, first)).problem).toBeTruthy();
    test.setTime("2026-06-17T05:56:00Z");
    expect((await test.members.undo(id, second)).problem).toBeTruthy();
    expect((await test.members.find(id))?.entries["2026-06-17"].out).toBe(at("9:50"));
  });
});

describe("the list for the admin", () => {
  it("has everyone, admins too, with entries of the whole months only", async () => {
    test.setTime("2026-06-17T05:41:20Z");
    await test.addPerson("boss", { role: "admin" });
    const id = await test.addPerson("range", { joined: "2026-05-01" });
    for (const date of ["2026-05-20", "2026-06-10", "2026-06-16"])
      saved(await test.members.change(id, (me, now) => saveDay(me, now, { date, in: at("9:30") })));
    const list = await test.members.list("2026-06-15", "2026-06-30");
    expect(list.some((member) => member.username === "boss")).toBe(true);
    const found = list.find((member) => member.id === id);
    expect(Object.keys(found?.entries ?? {}).sort()).toEqual(["2026-06-10", "2026-06-16"]);
  });
});
