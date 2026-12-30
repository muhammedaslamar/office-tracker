import { daysApart, type IsoDate } from "@/domain/calendar-date";
import type { Entry, Now, Person } from "@/domain/day";
import { formatDate, formatTime } from "@/domain/format";
import { type Minutes, MINUTES_IN_DAY } from "@/domain/local-time";
import { placeTimes } from "@/domain/punch-times";
import { type Leave, shiftOn } from "@/domain/schedule";
import type { Change, Outcome } from "./change";
import { dateProblem } from "./date-range";

/** Typed clock times are minutes from 0 to 1439. */
export interface DayInput {
  date: IsoDate;
  in?: Minutes;
  out?: Minutes;
  leave?: Leave;
  /** The saved day that the form started from. */
  was?: SavedDay;
}
export type SavedDay = Pick<Entry, "in" | "out" | "leave">;

export function savedDay(person: Person, date: IsoDate): SavedDay {
  const { in: start, out: end, leave } = person.entries[date] ?? {};
  return { in: start, out: end, leave };
}

/* Saving can replace the whole day, so a punch from another phone would be lost. */
function changeProblem(person: Person, date: IsoDate, was?: SavedDay): string | undefined {
  if (was && !isSameDay(was, savedDay(person, date)))
    return `${formatDate(date)} was changed on another device. Check it again.`;
}

const isSameDay = (a: SavedDay, b: SavedDay) =>
  a.in === b.in && a.out === b.out && a.leave === b.leave;

export interface DayProblems {
  in?: string;
  out?: string;
  date?: string;
}

/** An entry that is changed on a later day keeps a mark that everyone can see. */
function entryChange(person: Person, { today }: Now, date: IsoDate, values: Entry): Change {
  const edited = date < today ? today : person.entries[date]?.edited;
  const entry = {
    ...(values.in != null && { in: values.in }),
    ...(values.out != null && { out: values.out }),
    ...(values.leave && { leave: values.leave }),
    ...(edited && { edited }),
  };
  return { kind: "entry", date, entry: Object.keys(entry).length ? entry : null };
}

export function punchIn(person: Person, now: Now): Outcome {
  const entry = person.entries[now.today];
  if (entry?.in != null) return { problem: `You already punched in at ${formatTime(entry.in)}.` };
  if (entry?.leave === "full")
    return { problem: "You are on leave today. Change the leave first." };
  return { change: entryChange(person, now, now.today, { ...entry, in: now.minutes }) };
}

export function punchOut(person: Person, now: Now): Outcome {
  const entry = person.entries[now.today];
  if (entry?.in == null) return { problem: "Punch in first." };
  if (entry.out != null) return { problem: `You already punched out at ${formatTime(entry.out)}.` };
  if (now.minutes <= entry.in) return { problem: "You just punched in. Try again in a minute." };
  return { change: entryChange(person, now, now.today, { ...entry, out: now.minutes }) };
}

/** Checks a typed day. The entry holds its times on the work date. */
export function readDayInput(
  person: Person,
  now: Now,
  input: DayInput,
): { entry: Entry; problems: DayProblems } {
  const problems: DayProblems = { date: dateProblem(person, now, input.date) };
  const { leave } = input;
  if (leave === "full") return { entry: { leave }, problems };

  const shift = shiftOn(person.schedule, input.date);
  const times = placeTimes(input, shift, person.entries[input.date]);
  /* The current time, counted on the date that is edited. */
  const latest = now.minutes + daysApart(input.date, now.today) * MINUTES_IN_DAY;
  const tooLate = (minutes?: Minutes) =>
    minutes != null && minutes > latest
      ? input.date > now.today
        ? "This day has not started yet."
        : `It is only ${formatTime(now.minutes)} now.`
      : undefined;

  problems.in =
    times.in == null && times.out != null ? "Add the punch-in time first." : tooLate(times.in);
  problems.out =
    times.in != null && times.out != null && times.out <= times.in
      ? `Must be after ${formatTime(times.in)}.`
      : tooLate(times.out);
  return { entry: { ...times, leave }, problems };
}

export function saveDay(person: Person, now: Now, input: DayInput): Outcome {
  const changed = changeProblem(person, input.date, input.was);
  if (changed) return { problem: changed };
  if (input.leave && !shiftOn(person.schedule, input.date))
    return { problem: `${formatDate(input.date)} is a day off. You do not need leave.` };
  const { entry, problems } = readDayInput(person, now, input);
  const problem = problems.date ?? problems.in ?? problems.out;
  return problem ? { problem } : { change: entryChange(person, now, input.date, entry) };
}

export function markLeave(
  person: Person,
  now: Now,
  date: IsoDate,
  leave: Leave,
  was?: SavedDay,
): Outcome {
  const special = person.schedule.specialDays[date];
  const problem = dateProblem(person, now, date) ?? changeProblem(person, date, was);
  if (problem) return { problem };
  if (special?.kind === "holiday")
    return {
      problem: `${formatDate(date)} is already a holiday (${special.name}). You do not need leave.`,
    };
  if (!shiftOn(person.schedule, date))
    return { problem: `${formatDate(date)} is already a week off. You do not need leave.` };
  const entry = leave === "full" ? { leave } : { ...person.entries[date], leave };
  return { change: entryChange(person, now, date, entry) };
}

export function removeLeave(person: Person, now: Now, date: IsoDate): Outcome {
  const entry = person.entries[date];
  if (!entry?.leave) return { problem: `${formatDate(date)} has no leave.` };
  return { change: entryChange(person, now, date, { ...entry, leave: undefined }) };
}
