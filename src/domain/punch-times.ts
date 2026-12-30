import type { Entry } from "./day";
import { type Minutes, MINUTES_IN_DAY } from "./local-time";
import type { ShiftTimes } from "./schedule";

const HALF_DAY = MINUTES_IN_DAY / 2;
/** After the shift ends, a punch-out still belongs to that day for this long. */
const LATE_PUNCH_OUT = 6 * 60;
/** On a day off there is no shift end, so the punch-in decides. */
const LONGEST_DAY_OFF_WORK = 16 * 60;

/** The latest time for the punch-out of a day, counted on that date. It is midnight or later. */
export function openUntil(shift: ShiftTimes | null, punchIn: Minutes): Minutes {
  if (!shift) return Math.max(MINUTES_IN_DAY, punchIn + LONGEST_DAY_OFF_WORK);
  return Math.max(MINUTES_IN_DAY, shift.end + LATE_PUNCH_OUT);
}

/** The time a clock shows, from 0 to 1439. */
export const clockTime = (minutes: Minutes) =>
  ((minutes % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY;

/**
 * Typed clock times as minutes on the work date.
 * They follow the shift: on a night shift 0:20 is after midnight. A punch-out before the punch-in is on
 * the next day, when that is not too late for the shift.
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
  if (typed.out == null || start == null || typed.out > start) return { in: start, out: typed.out };
  const nextDay = typed.out + MINUTES_IN_DAY;
  return { in: start, out: nextDay <= openUntil(shift, start) ? nextDay : typed.out };
}

function nearShiftStart(typed: Minutes | undefined, shift: ShiftTimes | null) {
  if (typed == null || !shift) return typed;
  if (shift.end >= MINUTES_IN_DAY && typed < shift.start - HALF_DAY) return typed + MINUTES_IN_DAY;
  const isEveningBefore = shift.start < HALF_DAY / 4 && typed > shift.start + HALF_DAY * 1.5;
  return isEveningBefore ? typed - MINUTES_IN_DAY : typed;
}
