import { firstDateOf, type Now, type Person } from "@/domain/day";
import { formatDate, plural } from "@/domain/format";
import { reportFor, summarizeMonth } from "@/domain/summary";
import { monthOf } from "@/domain/calendar-date";

const cutDates = (person: Person, { today, minutes }: Now) =>
  reportFor(person, firstDateOf(person), today, { today, minutes }).cuts.map((cut) => cut.date);

const lateToday = (person: Person, now: Now) =>
  summarizeMonth(person, monthOf(now.today), now).days.find((day) => day.date === now.today)?.late;

function say(dates: string[], one: string, many: string): string {
  if (!dates.length) return "";
  return dates.length === 1
    ? `${formatDate(dates[0])} is ${one}.`
    : `${plural(dates.length, "day")} are ${many}.`;
}

/** Says which salary cuts a change adds or removes, or "" when they stay the same. */
export function cutNews(before: Person, after: Person, now: Now): string {
  const [old, current] = [cutDates(before, now), cutDates(after, now)];
  const added = current.filter((date) => !old.includes(date));
  const removed = old.filter((date) => !current.includes(date));
  return [
    say(removed, "no longer a salary cut", "no longer salary cuts"),
    say(added, "now a half-day salary cut", "now half-day salary cuts"),
  ]
    .filter(Boolean)
    .join(" ");
}

/** Says when a change makes today late, or no longer late. */
export function lateNews(before: Person, after: Person, now: Now): string {
  const late = lateToday(after, now);
  if (lateToday(before, now) === late) return "";
  return late ? `You are now ${late} min late today.` : "You are no longer late today.";
}
