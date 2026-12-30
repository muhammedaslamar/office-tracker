import { type DayInput, readDayInput } from "@/application/attendance";
import { applyChange } from "@/application/change";
import { type IsoDate, monthOf } from "@/domain/calendar-date";
import type { Entry, Now, Person } from "@/domain/day";
import { fromTimeInput, toTimeInput } from "@/domain/format";
import { type Leave, shiftOn } from "@/domain/schedule";
import { summarizeMonth } from "@/domain/summary";

/** A day while someone edits it, as the inputs hold it. */
export interface DayDraft {
  date: IsoDate;
  in: string;
  out: string;
  leave: Leave | "none";
  /** The saved day it started from. */
  source: string;
}

const entryOf = (person: Person, date: IsoDate): Entry => person.entries[date] ?? {};
const sourceOf = (person: Person, date: IsoDate) => JSON.stringify(entryOf(person, date));

export function draftOf(person: Person, date: IsoDate): DayDraft {
  const entry = entryOf(person, date);
  /* A day that became a day off needs no leave, so the form starts without it. */
  const leave = shiftOn(person.schedule, date) ? entry.leave : undefined;
  return {
    date,
    in: toTimeInput(entry.in),
    out: toTimeInput(entry.out),
    leave: leave ?? "none",
    source: sourceOf(person, date),
  };
}

/** The typed draft, or a new one when the day or its saved values changed meanwhile. */
export function currentDraft(person: Person, date: IsoDate, typed: DayDraft | null): DayDraft {
  const isCurrent = typed?.date === date && typed.source === sourceOf(person, date);
  return isCurrent ? typed : draftOf(person, date);
}

export function isChanged(person: Person, draft: DayDraft): boolean {
  const saved = draftOf(person, draft.date);
  return draft.in !== saved.in || draft.out !== saved.out || draft.leave !== saved.leave;
}

export function toDayInput(draft: DayDraft): DayInput {
  const isFull = draft.leave === "full";
  const [start, end] = [fromTimeInput(draft.in), fromTimeInput(draft.out)];
  return {
    date: draft.date,
    ...(!isFull && start != null && { in: start }),
    ...(!isFull && end != null && { out: end }),
    ...(draft.leave !== "none" && { leave: draft.leave }),
  };
}

/** The day as it would be after saving, with the salary cut it would bring. */
export function previewDay(person: Person, now: Now, draft: DayDraft) {
  const { entry, problems } = readDayInput(person, now, toDayInput(draft));
  const hasProblem = Boolean(problems.in || problems.out || problems.date);
  const { edited } = entryOf(person, draft.date);
  const after =
    isChanged(person, draft) && !hasProblem
      ? applyChange(person, { kind: "entry", date: draft.date, entry: { ...entry, edited } })
      : person;
  const { days, cuts } = summarizeMonth(after, monthOf(draft.date), now);
  return {
    day: days.find((day) => day.date === draft.date)!,
    cut: cuts.find((cut) => cut.date === draft.date),
    problems,
    canSave: isChanged(person, draft) && !hasProblem,
  };
}
