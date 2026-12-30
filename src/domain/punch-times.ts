import type { Entry } from "./day";
import { type Minutes, MINUTES_IN_DAY } from "./local-time";
import type { ShiftTimes } from "./schedule";

const HALF_DAY = MINUTES_IN_DAY / 2;

/** The time a clock shows, from 0 to 1439. */
export const clockTime = (minutes: Minutes) =>
  ((minutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;

/**
 * Typed clock times as minutes on the work date.
 * They follow the shift: on a night shift 0:20 is after midnight.
 * A time that is the same as the saved one keeps its date.
 */
export function placeTimes(
  typed: Pick<Entry, "in" | "out">,
  shift: ShiftTimes | null,
  saved: Entry = {},
): Pick<Entry, "in" | "out"> {
  const isSaved = (key: "in" | "out") => saved[key] != null && typed[key] === clockTime(saved[key]);
  const start = isSaved("in") ? saved.in : nearShiftStart(typed.in, shift);

  if (isSaved("out") && (start == null || saved.out! > start)) return { in: start, out: saved.out };
  const isNight = shift != null && shift.end >= MINUTES_IN_DAY;
  const isNextDay = isNight && typed.out != null && start != null && typed.out <= start;
  return { in: start, out: isNextDay ? typed.out! + MINUTES_IN_DAY : typed.out };
}

function nearShiftStart(typed: Minutes | undefined, shift: ShiftTimes | null) {
  if (typed == null || !shift) return typed;
  if (shift.end >= MINUTES_IN_DAY && typed < shift.start - HALF_DAY) return typed + MINUTES_IN_DAY;
  const isEveningBefore = shift.start < HALF_DAY / 4 && typed > shift.start + HALF_DAY * 1.5;
  return isEveningBefore ? typed - MINUTES_IN_DAY : typed;
}
