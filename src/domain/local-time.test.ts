import { describe, expect, it } from "vitest";
import { isTimeZone, minutesOn, toInstant, toLocal } from "./local-time";
import { at } from "./testing";

describe("local time", () => {
  it("shows an instant on the clock of the time zone, without seconds", () => {
    const instant = new Date("2026-06-17T05:41:59Z");
    expect(toLocal(instant, "Asia/Dubai")).toEqual({ date: "2026-06-17", minutes: at("9:41") });
    expect(toLocal(instant, "Asia/Kolkata")).toEqual({ date: "2026-06-17", minutes: at("11:11") });
  });

  it("uses the date of the time zone, not of the server", () => {
    expect(toLocal(new Date("2026-06-30T21:00:00Z"), "Asia/Dubai")).toEqual({
      date: "2026-07-01",
      minutes: at("1:00"),
    });
  });

  it("counts past midnight for the end of a night shift", () => {
    const sixInTheMorning = new Date("2026-07-01T02:00:00Z");
    expect(minutesOn("2026-06-30", sixInTheMorning, "Asia/Dubai")).toBe(at("30:00"));
  });

  it.each(["Asia/Dubai", "America/New_York", "Asia/Kathmandu", "UTC"])(
    "gives the same time back in %s",
    (timeZone) => {
      for (const minutes of [-10, 0, at("9:41"), at("23:59"), at("30:00")]) {
        const instant = toInstant("2026-06-17", minutes, timeZone);
        expect(minutesOn("2026-06-17", instant, timeZone)).toBe(minutes);
      }
    },
  );

  it("works on the days when clocks change", () => {
    const zone = "Europe/Berlin";
    for (const date of ["2026-03-29", "2026-10-25"]) {
      const instant = toInstant(date, at("9:30"), zone);
      expect(minutesOn(date, instant, zone)).toBe(at("9:30"));
    }
    const missing = toInstant("2026-03-29", at("2:30"), zone);
    expect(minutesOn("2026-03-29", missing, zone)).toBeGreaterThanOrEqual(at("2:30"));
  });

  it("knows real time zones", () => {
    expect(isTimeZone("Asia/Dubai")).toBe(true);
    expect(isTimeZone("Moon/Base")).toBe(false);
  });
});
