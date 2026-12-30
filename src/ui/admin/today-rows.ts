import { matchesName, type PersonNow } from "@/application/admin-people";
import type { Member } from "@/application/ports";
import { monthOf } from "@/domain/calendar-date";
import type { Day } from "@/domain/day";
import type { Minutes } from "@/domain/local-time";
import { type MonthSummary, summarizeMonth } from "@/domain/summary";

export const TODAY_GROUPS = [
  ["all", "Everyone"],
  ["ontime", "On time"],
  ["late", "Late"],
  ["leave", "On leave"],
  ["not-in", "Not punched in"],
  ["not-started", "Not started"],
  ["off", "Day off"],
] as const;
export type TodayGroup = (typeof TODAY_GROUPS)[number][0];

export interface TodayRow {
  person: Member;
  summary: MonthSummary;
  day: Day;
  group: TodayGroup;
  /** The time on the work date of this person. */
  minutes: Minutes;
}

/* People who need a look come first when late minutes tie. */
const ORDER: TodayGroup[] = ["late", "not-in", "ontime", "not-started", "leave", "off"];

function groupOf(day: Day): TodayGroup {
  if (day.late) return "late";
  if (day.in != null) return "ontime";
  if (day.leave && day.shift) return "leave";
  return day.status === "not-in" || day.status === "not-started" ? day.status : "off";
}

/** Everyone who can log in, on their own work date. */
export function todayRows(people: PersonNow[]): TodayRow[] {
  return people
    .filter(({ person }) => person.isActive)
    .map(({ person, now }) => {
      const summary = summarizeMonth(person, monthOf(now.today), now);
      const day = summary.days.find(({ date }) => date === now.today)!;
      return { person, summary, day, group: groupOf(day), minutes: now.minutes };
    })
    .sort(
      (a, b) =>
        ORDER.indexOf(a.group) - ORDER.indexOf(b.group) ||
        a.person.name.localeCompare(b.person.name),
    );
}

export const isShown = (row: TodayRow, group: TodayGroup, query: string) =>
  (group === "all" || row.group === group) && matchesName(query, row.person);
