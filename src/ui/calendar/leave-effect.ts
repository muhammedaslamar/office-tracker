import { formatTime } from "@/domain/format";
import { expectedTimes, type Leave, type ShiftTimes } from "@/domain/schedule";

/** What a leave does to the day, in one sentence. */
export function leaveEffect(leave: Leave, shift: ShiftTimes): string {
  const { start, end } = expectedTimes(shift, leave);
  if (leave === "full") return "No punches needed and no late minutes.";
  if (leave === "first") return `Your day starts at ${formatTime(start)}.`;
  return `Your day ends at ${formatTime(end)}.`;
}
