import { fromTimeInput } from "@/domain/format";
import { MINUTES_IN_DAY } from "@/domain/local-time";
import type { ShiftTimes } from "@/domain/schedule";

/** Two typed times, as the inputs hold them. */
export interface TypedTimes {
  start: string;
  end: string;
}

export type ReadShift =
  | { shift: ShiftTimes; note: string; error?: undefined }
  | { shift?: undefined; error: string; wrong: keyof TypedTimes };

/** Typed times as a shift. An end at or before the start is on the next day. */
export function readShift(typed: TypedTimes): ReadShift {
  const start = fromTimeInput(typed.start);
  const end = fromTimeInput(typed.end);
  if (start == null) return { error: "Enter a start time.", wrong: "start" };
  if (end == null) return { error: "Enter an end time.", wrong: "end" };
  if (start === end) return { error: "The start and end cannot be the same.", wrong: "end" };
  if (end > start) return { shift: { start, end }, note: "" };
  return { shift: { start, end: end + MINUTES_IN_DAY }, note: "Ends next day" };
}
