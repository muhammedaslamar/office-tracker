import { type IsoDate, type IsoMonth, monthOf } from "@/domain/calendar-date";
import { type Day, firstDateOf, type Now } from "@/domain/day";
import { formatLongDate, formatMonth } from "@/domain/format";
import { type MonthSummary, reportFor, summarizeMonth } from "@/domain/summary";
import { workDateAt } from "@/domain/work-date";
import type { Member } from "./ports";
import { makeFileName, type Range, rangeName, recordsWorkbook, summaryWorkbook } from "./workbook";

/** What the admin pages show about people. The pages and the Excel files use the same rules. */
export interface PersonNow {
  person: Member;
  now: Now;
}

/** Everyone has an own work date: it can be another time zone, or a night shift. */
export const peopleAt = (members: Member[], time: Date): PersonNow[] =>
  members.map((person) => ({ person, now: workDateAt(person, time) }));

/** The earliest date with attendance of anybody. */
export const firstDateOfAll = (members: Member[], today: IsoDate): IsoDate =>
  members.map(firstDateOf).reduce((first, date) => (date < first ? date : first), today);

export const matchesName = (query: string, { name, username }: Member): boolean =>
  `${name} ${username}`.toLowerCase().includes(query.trim().toLowerCase());

/* Attendance records */
export const RECORD_STATUSES = [
  ["all", "All statuses"],
  ["ontime", "On time"],
  ["late", "Late"],
  ["cut", "Half-day cut"],
  ["leave", "Leave"],
  ["missing", "Missing punch"],
  ["not-in", "Not punched in"],
  ["not-started", "Shift not started"],
] as const;
export type RecordStatus = (typeof RECORD_STATUSES)[number][0];

export interface RecordFilters {
  /** The id of one person, or "all". */
  person: string;
  status: RecordStatus;
  query: string;
  isLateOnly: boolean;
}
export const NO_FILTERS: RecordFilters = {
  person: "all",
  status: "all",
  query: "",
  isLateOnly: false,
};

export interface AttendanceRecord {
  person: Member;
  day: Day;
}

const DAYS_OFF = ["none", "off", "holiday", "upcoming"];

/** Working days up to today, and days off with a punch. A disabled person is not expected today. */
function isRecord(day: Day, { person, now }: PersonNow): boolean {
  if (day.in != null) return true;
  if (day.date > now.today || DAYS_OFF.includes(day.status)) return false;
  return person.isActive || day.date < now.today;
}

/** One word of the search: a day, a year, a date such as 20/05/2026, or part of a name or month. */
function matchesWord(word: string, { person, day }: AttendanceRecord): boolean {
  const [year, month, date] = day.date.split("-").map(Number);
  if (/^\d+$/.test(word))
    return word.length > 2 ? String(year).startsWith(word) : Number(word) === date;
  if (/^\d+\/[\d/]*$/.test(word)) {
    const [d, m, y] = word.split("/");
    const isYear = !y || [year, year % 100].includes(Number(y));
    return Number(d) === date && (!m || Number(m) === month) && isYear;
  }
  const text = `${person.name} ${person.username} ${formatLongDate(day.date)}`;
  return text.toLowerCase().includes(word);
}

/** Newest first, then by name. */
export function findRecords(
  people: PersonNow[],
  { from, to }: Range,
  filters: RecordFilters,
): AttendanceRecord[] {
  const { status } = filters;
  const words = filters.query
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
  const hasStatus = (day: Day) =>
    status === "all" || (status === "late" ? day.late > 0 : day.status === status);
  return people
    .filter(({ person }) => filters.person === "all" || person.id === filters.person)
    .flatMap((one) =>
      reportFor(one.person, from, to, one.now)
        .days.filter((day) => isRecord(day, one))
        .map((day) => ({ person: one.person, day })),
    )
    .filter(
      (record) =>
        hasStatus(record.day) &&
        (!filters.isLateOnly || record.day.late > 0) &&
        words.every((word) => matchesWord(word, record)),
    )
    .sort(
      (a, b) => b.day.date.localeCompare(a.day.date) || a.person.name.localeCompare(b.person.name),
    );
}

export function recordsFile(people: PersonNow[], range: Range, filters: RecordFilters) {
  const person = people.find((one) => one.person.id === filters.person)?.person.name ?? "";
  const [, status] = RECORD_STATUSES.find(([key]) => key === filters.status)!;
  const name = makeFileName(
    "attendance",
    person,
    rangeName(range),
    filters.status === "all" ? "" : status,
    filters.isLateOnly ? "late days" : "",
    filters.query.trim() ? "search" : "",
  );
  return recordsWorkbook(findRecords(people, range, filters), name);
}

/* Monthly summary */
export interface PersonSummary {
  person: Member;
  summary: MonthSummary;
}

/** One line for each person who had an account in that month, sorted by name. */
export function summarizePeople(
  people: PersonNow[],
  month: IsoMonth,
  query: string,
): PersonSummary[] {
  return people
    .filter(({ person }) => monthOf(person.joined) <= month && matchesName(query, person))
    .map(({ person, now }) => ({ person, summary: summarizeMonth(person, month, now) }))
    .sort((a, b) => a.person.name.localeCompare(b.person.name));
}

export const summaryFile = (people: PersonNow[], month: IsoMonth, query: string) =>
  summaryWorkbook(
    summarizePeople(people, month, query),
    makeFileName("summary", formatMonth(month), query.trim() ? "search" : ""),
  );
