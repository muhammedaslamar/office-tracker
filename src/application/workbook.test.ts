import { describe, expect, it } from "vitest";
import { at, now, person } from "@/domain/testing";
import { makeFileName, personWorkbook, rangeName } from "./workbook";

const june = { from: "2026-06-01", to: "2026-06-30" };

describe("the Excel report", () => {
  it("has every day up to today, and totals that match the app", () => {
    const me = {
      ...person({
        limit: 60,
        joined: "2026-06-15",
        entries: {
          "2026-06-15": { in: at("10:40"), out: at("18:30") },
          "2026-06-16": { in: at("9:35"), out: at("18:30"), edited: "2026-06-17" },
        },
      }),
      name: "=1+1",
    };
    const { fileName, sheets } = personWorkbook(me, june, now("2026-06-17"), "Office Tracker");
    expect(fileName).toBe("office-tracker-june-2026.xlsx");
    const [days, totals] = sheets;
    expect(days.rows.map((row) => row[5])).toEqual(["Half-day cut", "Late", expect.any(String)]);
    expect(days.rows[1]).toEqual([
      { date: "2026-06-16" },
      "Tuesday",
      { time: at("9:35") },
      { time: at("18:30") },
      5,
      "Late",
      { date: "2026-06-17" },
    ]);
    expect(totals.rows).toContainEqual(["Name", "=1+1"]);
    expect(totals.rows).toContainEqual(["Late minutes used", 5]);
    expect(totals.rows).toContainEqual(["Half-day cuts", 1]);
  });

  it("gets a clear name", () => {
    expect(rangeName({ from: "2026-05-11", to: "2026-06-12" })).toBe("11 May to 12 June 2026");
    expect(rangeName({ from: "2025-12-30", to: "2026-01-02" })).toBe(
      "30 December 2025 to 2 January 2026",
    );
    expect(makeFileName("Zoë D'Arc", "June 2026")).toBe("zoe-d-arc-june-2026.xlsx");
    expect(makeFileName('"../x"\r\n')).toBe("x.xlsx");
  });
});
