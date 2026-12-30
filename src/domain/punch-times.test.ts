import { describe, expect, it } from "vitest";
import { placeTimes } from "./punch-times";
import { at, NIGHT, OFFICE } from "./testing";

describe("typed punch times", () => {
  it("stay on the date for a day shift", () => {
    expect(placeTimes({ in: at("9:41"), out: at("18:34") }, OFFICE)).toEqual({
      in: at("9:41"),
      out: at("18:34"),
    });
  });

  it("pass midnight on a night shift", () => {
    expect(placeTimes({ in: at("22:10"), out: at("6:00") }, NIGHT)).toEqual({
      in: at("22:10"),
      out: at("30:00"),
    });
    expect(placeTimes({ in: at("0:20"), out: at("6:00") }, NIGHT)).toEqual({
      in: at("24:20"),
      out: at("30:00"),
    });
  });

  it("can be on the evening before a shift that starts just after midnight", () => {
    const shift = { start: at("0:30"), end: at("8:30") };
    expect(placeTimes({ in: at("23:50") }, shift).in).toBe(-10);
  });

  it("keep the date of a saved time that did not change", () => {
    const saved = { in: at("9:30"), out: at("24:20") };
    expect(placeTimes({ in: at("9:40"), out: at("0:20") }, OFFICE, saved)).toEqual({
      in: at("9:40"),
      out: at("24:20"),
    });
  });

  it("can be after midnight on an evening shift and on a day off", () => {
    const evening = { start: at("14:00"), end: at("23:00") };
    expect(placeTimes({ in: at("14:00"), out: at("0:30") }, evening).out).toBe(at("24:30"));
    expect(placeTimes({ in: at("22:00"), out: at("6:00") }, null).out).toBe(at("30:00"));
  });

  it("do not turn a typing mistake into the next day", () => {
    expect(placeTimes({ in: at("9:30"), out: at("5:00") }, OFFICE).out).toBe(at("5:00"));
  });
});
