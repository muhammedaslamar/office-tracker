import { expect, it } from "vitest";
import { specialDayInput } from "./input";
import { nameProblem } from "./visible-text";

const check = (text: string) => nameProblem(text, "Missing");

it("allows names in every language, and emoji", () => {
  for (const name of ["Zoë", "ന്\u200dറെ", "می\u200cخواهم", "Family 👨\u200d👩\u200d👧 day"])
    expect(check(name)).toBeUndefined();
  expect(specialDayInput.safeParse({ kind: "holiday", name: "👨\u200d👩\u200d👧" }).success).toBe(
    true,
  );
});

it("refuses empty, long and misleading names", () => {
  expect(check("  \u200d ")).toBe("Missing");
  expect(check("a".repeat(61))).toBe("Use at most 60 characters.");
  for (const name of ["a\u202eb", "a\nb", "a\u0000b"])
    expect(check(name)).toBe("Use only letters, numbers and signs.");
});
