import { firstDayOf, type IsoDate, lastDayOf, monthOf, weekdayOf } from "@/domain/calendar-date";
import type { Day, Now, Person } from "@/domain/day";
import { dayWord } from "@/domain/day-label";
import {
  formatDate,
  formatDateWithYear,
  formatMonth,
  formatShortDate,
  WEEKDAY_NAMES,
} from "@/domain/format";
import type { Minutes } from "@/domain/local-time";
import { limitFor } from "@/domain/schedule";
import { type MonthSummary, reportFor } from "@/domain/summary";

/** An Excel file without knowing how it is written. Text is always text, never a formula. */
export type Cell = string | number | null | { date: IsoDate } | { time: Minutes };
export interface Sheet {
  name: string;
  columns: { label: string; width: number }[];
  rows: Cell[][];
}
export interface Workbook {
  fileName: string;
  sheets: Sheet[];
}

export interface Range {
  from: IsoDate;
  to: IsoDate;
}

const DAY_COLUMNS = [
  { label: "Date", width: 14 },
  { label: "Day", width: 12 },
  { label: "Punch in", width: 12 },
  { label: "Punch out", width: 12 },
  { label: "Late (min)", width: 11 },
  { label: "Status", width: 24 },
  { label: "Edited on", width: 14 },
];
const NAME_COLUMNS = [
  { label: "Name", width: 24 },
  { label: "Username", width: 18 },
];

function dayCells(day: Day): Cell[] {
  return [
    { date: day.date },
    WEEKDAY_NAMES[weekdayOf(day.date)],
    day.in == null ? null : { time: day.in },
    day.out == null ? null : { time: day.out },
    day.late,
    dayWord(day),
    day.edited ? { date: day.edited } : null,
  ];
}

/** "June 2026" for one whole month, or "1 May 2026 to 12 June 2026". */
export function rangeName({ from, to }: Range): string {
  const month = monthOf(from);
  if (from === firstDayOf(month) && to === lastDayOf(month)) return formatMonth(month);
  if (from === to) return formatDateWithYear(from);
  const isSameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${isSameYear ? formatShortDate(from) : formatDateWithYear(from)} to ${formatDateWithYear(to)}`;
}

/** Letters of every language stay out of file names, because old systems break them. */
export function makeFileName(...parts: string[]): string {
  const words = parts
    .join(" ")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${words.slice(0, 100)}.xlsx`;
}

/** The report of one person: totals, and every day up to today. */
export function personWorkbook(
  person: Person & { name: string },
  range: Range,
  now: Now,
  fileStart: string,
): Workbook {
  const report = reportFor(person, range.from, range.to, now);
  const days = report.days.filter((day) => day.date <= now.today && day.status !== "none");
  const isMonth = rangeName(range) === formatMonth(monthOf(range.from));
  const totals: Cell[][] = [
    ["Name", person.name],
    ["Period", rangeName(range)],
    ["Late minutes used", report.used],
    ...(isMonth ? [["Monthly late limit", limitFor(person.schedule, monthOf(range.from))]] : []),
    ["Late days", report.lateDays],
    ["Leave days", report.leaveDays],
    ["Half-day cuts", report.cuts.length],
    ...report.cuts.map((cut): Cell[] => [
      "Half-day cut",
      `${formatDate(cut.date)}, ${cut.minutes} min late`,
    ]),
  ];
  return {
    fileName: makeFileName(fileStart, rangeName(range)),
    sheets: [
      { name: "Days", columns: DAY_COLUMNS, rows: days.map(dayCells) },
      {
        name: "Totals",
        columns: [
          { label: "Total", width: 22 },
          { label: "Value", width: 36 },
        ],
        rows: totals,
      },
    ],
  };
}

type Named = { name: string; username: string };

export function recordsWorkbook(
  records: { person: Named; day: Day }[],
  fileName: string,
): Workbook {
  const rows = records.map(({ person, day }) => [person.name, person.username, ...dayCells(day)]);
  return {
    fileName,
    sheets: [{ name: "Attendance", columns: [...NAME_COLUMNS, ...DAY_COLUMNS], rows }],
  };
}

export function summaryWorkbook(
  people: { person: Named; summary: MonthSummary }[],
  fileName: string,
): Workbook {
  const labels = [
    "Late minutes used",
    "Monthly late limit",
    "Late minutes left",
    "Late days",
    "Leave days",
    "Missing punches",
    "Half-day cuts",
  ];
  const rows = people.map(({ person, summary }) => [
    person.name,
    person.username,
    summary.used,
    summary.limit,
    summary.left,
    summary.lateDays,
    summary.leaveDays,
    summary.missingDays,
    summary.cuts.length,
    summary.cuts.map((cut) => formatDate(cut.date)).join(", "),
  ]);
  return {
    fileName,
    sheets: [
      {
        name: "Summary",
        columns: [
          ...NAME_COLUMNS,
          ...labels.map((label) => ({ label, width: 18 })),
          { label: "Cut dates", width: 30 },
        ],
        rows,
      },
    ],
  };
}
