import * as rules from "@/application/attendance";
import { type IsoDate, isIsoDate } from "@/domain/calendar-date";
import type { Now, Person } from "@/domain/day";
import { LEAVE_LABELS } from "@/domain/day-label";
import { formatDate, formatTime } from "@/domain/format";
import { type Leave, shiftOn } from "@/domain/schedule";
import { leaveEffect } from "../calendar/leave-effect";

export interface LeaveResult {
  text: string;
  canSave: boolean;
  isProblem?: boolean;
}

/** What the chosen leave does, or why it cannot be saved. */
export function leaveResult(person: Person, now: Now, date: IsoDate, leave: Leave): LeaveResult {
  /* While a year is being typed the date starts with 0. */
  if (!isIsoDate(date) || date < "1000") return { text: "Choose a date.", canSave: false };
  const outcome = rules.markLeave(person, now, date, leave);
  if (outcome.problem !== undefined)
    return { text: outcome.problem, canSave: false, isProblem: true };

  const entry = person.entries[date] ?? {};
  if (entry.leave === leave)
    return { text: `${formatDate(date)} already has this leave.`, canSave: false };
  const removes =
    leave === "full" && entry.in != null
      ? ` This removes the punch-in at ${formatTime(entry.in)}.`
      : "";
  const replaces = entry.leave ? ` This replaces ${LEAVE_LABELS[entry.leave].toLowerCase()}.` : "";
  const effect = leaveEffect(leave, shiftOn(person.schedule, date)!);
  return { text: `${formatDate(date)}: ${effect}${removes || replaces}`, canSave: true };
}
