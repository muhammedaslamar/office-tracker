import { describe, expect, it } from "vitest";
import type { Entry } from "@/domain/day";
import { at, NIGHT, person as makePerson } from "@/domain/testing";
import {
  findRecords,
  firstDateOfAll,
  NO_FILTERS,
  peopleAt,
  type RecordFilters,
  recordsFile,
  summarizePeople,
} from "./admin-people";
import type { Member } from "./ports";

const june = { from: "2026-06-01", to: "2026-06-30" };
const punched = (time: string): Entry => ({ in: at(time), out: at("18:30") });

function member(name: string, values: Partial<Member> & Parameters<typeof makePerson>[0] = {}) {
  const { shift, joined = "2026-06-15", entries, ...others } = values;
  const id = name.toLowerCase();
  return {
    ...makePerson({ shift, joined, entries }),
    ...{ id, name, username: `${id}.s`, timeZone: "Asia/Dubai", isActive: true },
    ...others,
  };
}

const ana = member("Ana", {
  entries: { "2026-06-15": punched("9:50"), "2026-06-16": punched("9:20") },
});
const ben = member("Ben", {
  isActive: false,
  disabled: [{ from: "2026-06-17", until: null }],
  entries: { "2026-06-15": { leave: "full" } },
});
/* 9:41 am on Wednesday 17 June 2026 in Dubai. */
const people = peopleAt([ana, ben], new Date("2026-06-17T05:41:00Z"));
const find = (filters: Partial<RecordFilters> = {}) =>
  findRecords(people, june, { ...NO_FILTERS, ...filters }).map(
    ({ person, day }) => `${person.name} ${day.date.slice(8)} ${day.status}`,
  );

describe("attendance records", () => {
  it("are working days up to today, newest first", () => {
    /* Ben is disabled, so nobody waits for him today. */
    expect(find()).toEqual([
      "Ana 17 not-in",
      "Ana 16 ontime",
      "Ben 16 missing",
      "Ana 15 late",
      "Ben 15 leave",
    ]);
  });

  it("end when a person is disabled", () => {
    const [later] = peopleAt([ben], new Date("2026-08-31T05:00:00Z"));
    const august = { from: "2026-08-01", to: "2026-08-31" };
    expect(findRecords([later], august, NO_FILTERS)).toEqual([]);
    expect(summarizePeople([later], "2026-08", "")[0].summary.missingDays).toBe(0);
    expect(summarizePeople([later], "2026-06", "")[0].summary.missingDays).toBe(1);
  });

  it("can be filtered", () => {
    expect(find({ person: "ben", status: "leave" })).toEqual(["Ben 15 leave"]);
    expect(find({ status: "late" })).toEqual(["Ana 15 late"]);
    expect(find({ isLateOnly: true })).toEqual(["Ana 15 late"]);
  });

  it("can be searched by name and date", () => {
    expect(find({ query: "ana 16" })).toEqual(["Ana 16 ontime"]);
    expect(find({ query: "monday june" })).toHaveLength(2);
    expect(find({ query: "15/06/2026" })).toHaveLength(2);
    expect(find({ query: "15/06/26 ben.s" })).toEqual(["Ben 15 leave"]);
    expect(find({ query: "2026" })).toHaveLength(5);
    expect(find({ query: "nobody" })).toEqual([]);
  });

  it("keep punches on a day off", () => {
    const cleo = member("Cleo", { entries: { "2026-06-20": punched("10:00") } });
    const later = peopleAt([cleo], new Date("2026-06-22T05:00:00Z"));
    const dates = findRecords(later, june, NO_FILTERS).map((record) => record.day.date);
    expect(dates).toContain("2026-06-20");
    expect(dates).not.toContain("2026-06-21");
  });

  it("go into a file with the filters in its name", () => {
    const filters: RecordFilters = { ...NO_FILTERS, person: "ana", status: "late" };
    const { fileName, sheets } = recordsFile(people, june, filters);
    expect(fileName).toBe("attendance-ana-june-2026-late.xlsx");
    expect(sheets[0].rows).toHaveLength(1);
  });
});

describe("people", () => {
  it("each have their own work date", () => {
    const night = member("Night", { shift: NIGHT, entries: { "2026-06-16": { in: at("22:00") } } });
    const tokyo = member("Tokyo", { timeZone: "Asia/Tokyo" });
    const at2am = peopleAt([night, tokyo], new Date("2026-06-16T22:00:00Z"));
    expect(at2am.map(({ now }) => now.today)).toEqual(["2026-06-16", "2026-06-17"]);
  });

  it("are in the summary from the month in which they joined", () => {
    expect(summarizePeople(people, "2026-05", "")).toEqual([]);
    const [first, second] = summarizePeople(people, "2026-06", "");
    expect(first).toMatchObject({ person: { name: "Ana" }, summary: { used: 20, left: 100 } });
    expect(second.summary.leaveDays).toBe(1);
    expect(summarizePeople(people, "2026-06", "BEN")).toHaveLength(1);
    expect(firstDateOfAll([ana, ben], "2026-06-17")).toBe("2026-06-01");
  });
});
