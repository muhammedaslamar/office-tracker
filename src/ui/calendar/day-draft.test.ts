import { expect, it } from "vitest";
import { at, now, person } from "@/domain/testing";
import { draftOf, previewDay, toDayInput } from "./day-draft";
import { saveDay } from "@/application/attendance";

it("lets a day be saved that had leave before it became a week-off", () => {
  const date = "2026-06-04";
  const me = person({ entries: { [date]: { in: at("14:00"), leave: "first" } } });
  me.schedule.specialDays[date] = { kind: "week-off" };
  const draft = { ...draftOf(me, date), in: "13:30" };
  expect(draft.leave).toBe("none");
  expect(previewDay(me, now("2026-06-17"), draft).canSave).toBe(true);
  expect(saveDay(me, now("2026-06-17"), toDayInput(draft)).problem).toBeUndefined();
});
