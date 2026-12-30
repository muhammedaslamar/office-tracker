import { type Weekday, WEEKDAYS } from "@/domain/calendar-date";
import { toTimeInput } from "@/domain/format";
import type { Week } from "@/domain/schedule";
import { readShift, type TypedTimes } from "./shift-times";

/** The weekly shift while someone edits it. */
export interface WeekDraft {
  /** One pair of times for all working days. */
  isSame: boolean;
  all: TypedTimes;
  days: Record<Weekday, TypedTimes & { isOn: boolean }>;
}

const mapDays = <T>(read: (day: Weekday) => T) =>
  Object.fromEntries(WEEKDAYS.map((day) => [day, read(day)])) as Record<Weekday, T>;

export function draftOf(week: Week): WeekDraft {
  const first = Object.values(week).find(Boolean) ?? { start: 570, end: 1110 };
  const typed = (shift: { start: number; end: number }) => ({
    start: toTimeInput(shift.start),
    end: toTimeInput(shift.end),
  });
  const isSame = Object.values(week).every(
    (shift) => !shift || (shift.start === first.start && shift.end === first.end),
  );
  return {
    isSame,
    all: typed(first),
    days: mapDays((day) => ({ isOn: week[day] !== null, ...typed(week[day] ?? first) })),
  };
}

const workingDays = ({ days }: WeekDraft) =>
  WEEKDAYS.map((day) => days[day]).filter((day) => day.isOn);

export function hasDifferentTimes(draft: WeekDraft): boolean {
  const [first, ...others] = workingDays(draft);
  return others.some((day) => day.start !== first.start || day.end !== first.end);
}

/** Different times stay in the draft, so turning the switch back brings them back. */
export function setSame(draft: WeekDraft, isSame: boolean): WeekDraft {
  if (hasDifferentTimes(draft)) {
    const [{ start, end }] = workingDays(draft);
    return { ...draft, isSame, all: isSame ? { start, end } : draft.all };
  }
  return {
    ...draft,
    isSame,
    days: mapDays((day) => ({ ...draft.days[day], ...draft.all })),
  };
}

/** The first field that is wrong: a day or "all", and which of its times. */
export function findProblem(
  draft: WeekDraft,
): { day: Weekday | "all"; edge: "start" | "end" } | null {
  if (draft.isSame) {
    const read = readShift(draft.all);
    return read.error === undefined ? null : { day: "all", edge: read.wrong };
  }
  for (const day of WEEKDAYS) {
    if (!draft.days[day].isOn) continue;
    const read = readShift(draft.days[day]);
    if (read.error !== undefined) return { day, edge: read.wrong };
  }
  return null;
}

/** The week to save, or null when something is wrong or no day is on. */
export function readWeek(draft: WeekDraft): Week | null {
  if (findProblem(draft) || !workingDays(draft).length) return null;
  return mapDays((day) =>
    draft.days[day].isOn
      ? (readShift(draft.isSame ? draft.all : draft.days[day]).shift ?? null)
      : null,
  );
}
