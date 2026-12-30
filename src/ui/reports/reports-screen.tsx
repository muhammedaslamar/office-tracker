"use client";

import { useState } from "react";
import {
  firstDayOf,
  type IsoMonth,
  lastDayOf,
  monthOf,
  monthsBetween,
} from "@/domain/calendar-date";
import { type Day, firstDateOf } from "@/domain/day";
import { formatMonth, formatShortDate, plural } from "@/domain/format";
import { limitFor } from "@/domain/schedule";
import { type Report, reportFor } from "@/domain/summary";
import { useAttendance } from "../attendance/provider";
import { useDayEditor } from "../calendar/day-editor-sheet";
import { Button } from "../parts/button";
import { Checkbox, type Option, Segmented, Select } from "../parts/choices";
import { DownloadButton } from "../parts/download-button";
import { Field } from "../parts/field";
import { CutReason, Empty } from "../parts/notice";
import { useMessages } from "../parts/toast";
import { useLeave } from "../parts/use-leave";
import { LateChart } from "./late-chart";
import { DayList, DayTable } from "./report-days";
import {
  dateErrors,
  type DaySort,
  groupDays,
  isWhole,
  NEWEST_LAST,
  type Period,
  sortDays,
} from "./report-view";

type Mode = "month" | "custom";
interface View {
  mode: Mode;
  /** Nothing chosen yet is the current month. */
  month: IsoMonth | null;
  dates: Period | null;
  /** The person has left a date field, so a half-typed date is now a mistake. */
  isTyped: boolean;
  isLateOnly: boolean;
  sort: DaySort;
}
const START: View = {
  mode: "month",
  month: null,
  dates: null,
  isTyped: false,
  isLateOnly: false,
  sort: NEWEST_LAST,
};
const MODES: readonly Option<Mode>[] = [
  ["month", "By month"],
  ["custom", "Custom dates"],
];
const SORTS: readonly Option[] = [
  ["date ascending", "Oldest first"],
  ["date descending", "Newest first"],
  ["late descending", "Most late first"],
  ["late ascending", "Least late first"],
];

export function ReportsScreen() {
  const { me, now } = useAttendance();
  const { announce } = useMessages();
  const [view, setView] = useState(START);
  useLeave(() => setView(START));

  const [first, thisMonth] = [firstDateOf(me), monthOf(now.today)];
  const month = view.month ?? thisMonth;
  const isMonth = view.mode === "month";
  const dates = view.dates ?? { from: firstDayOf(thisMonth), to: now.today };
  const period = isMonth ? { from: firstDayOf(month), to: lastDayOf(month) } : dates;
  const errors = isMonth ? {} : dateErrors(dates, first, now.today);
  const hasErrors = Boolean(errors.from || errors.to);
  const showErrors = view.isTyped || (isWhole(dates.from) && isWhole(dates.to));

  const report = hasErrors ? null : reportFor(me, period.from, period.to, now);
  const past = report?.days.filter((day) => day.date <= now.today && day.status !== "none") ?? [];

  function change(changes: Partial<View>) {
    const next = { ...view, ...changes };
    setView(next);
    if (
      next.mode === "custom" &&
      next.dates &&
      Object.keys(dateErrors(next.dates, first, now.today)).length
    )
      return;
    const nextMonth = next.month ?? thisMonth;
    const range =
      next.mode === "month"
        ? { from: firstDayOf(nextMonth), to: lastDayOf(nextMonth) }
        : (next.dates ?? dates);
    const { lateDays } = reportFor(me, range.from, range.to, now);
    const name =
      next.mode === "month"
        ? formatMonth(nextMonth)
        : `${formatShortDate(range.from)} to ${formatShortDate(range.to)}`;
    announce(`${name}: ${plural(lateDays, "late day")}`);
  }

  const dateField = (key: keyof Period, label: string) => (
    <Field
      id={`report-${key}`}
      type="date"
      label={label}
      min={first}
      max={now.today}
      value={dates[key]}
      onChange={(event) =>
        change({ dates: { ...dates, [key]: event.target.value }, isTyped: false })
      }
      onBlur={() => setView((latest) => ({ ...latest, isTyped: true }))}
      error={showErrors ? errors[key] : undefined}
    />
  );
  const months = monthsBetween(monthOf(first), thisMonth).reverse();

  return (
    <div className="user-page">
      <header className="page-head">
        <h1>Reports</h1>
        <DownloadButton
          address={`/reports/excel?from=${period.from}&to=${period.to}`}
          disabled={!past.length}
        />
      </header>
      <div className="report">
        <div className="report-controls">
          <Segmented
            wide
            label="Period"
            options={MODES}
            value={view.mode}
            onChange={(mode) => change({ mode })}
          />
          {isMonth ? (
            <Select
              id="report-month"
              label="Month"
              hideLabel
              options={months.map((key) => [key, formatMonth(key)] as const)}
              value={month}
              onChange={(next) => change({ month: next })}
            />
          ) : (
            <div className="report-dates">
              {dateField("from", "From")}
              {dateField("to", "To")}
            </div>
          )}
        </div>
        {report && (
          <div className="report">
            <Totals report={report} limit={isMonth ? limitFor(me.schedule, month) : undefined} />
            <LateChart days={report.days} />
            {report.cuts.length > 0 && (
              <section className="report-reasons" aria-label="Reasons for half-day cuts">
                {report.cuts.map((cut) => (
                  <CutReason key={cut.date} cut={cut} />
                ))}
              </section>
            )}
            <Days
              days={past}
              period={{ from: period.from, to: period.to }}
              isLateOnly={view.isLateOnly}
              sort={view.sort}
              onChange={change}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Totals({ report, limit }: { report: Report; limit?: number }) {
  const items: [label: string, value: number, note?: string][] = [
    ["Late minutes used", report.used, limit ? `of ${limit}` : "min"],
    ["Late days", report.lateDays],
    ["Leave days", report.leaveDays],
    ["Half-day cuts", report.cuts.length],
  ];
  return (
    <dl className="card report-totals">
      {items.map(([label, value, note]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value}
            {note && <span className="muted"> {note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Days({
  days,
  period,
  isLateOnly,
  sort,
  onChange,
}: {
  days: Day[];
  period: Period;
  isLateOnly: boolean;
  sort: DaySort;
  onChange: (changes: { isLateOnly?: boolean; sort?: DaySort }) => void;
}) {
  const { now } = useAttendance();
  const { openDay } = useDayEditor();
  const shown = sortDays(isLateOnly ? days.filter((day) => day.late > 0) : days, sort);
  const groups = groupDays(shown, sort, period);
  return (
    <>
      <div className="report-days">
        <h2>Days</h2>
        <Checkbox
          id="report-late-only"
          isChecked={isLateOnly}
          onChange={(next) => onChange({ isLateOnly: next })}
        >
          Late days only
        </Checkbox>
        <div className="report-sort">
          <Select
            id="report-sort"
            label="Sort days"
            hideLabel
            options={SORTS}
            value={`${sort.key} ${sort.direction}`}
            onChange={(next) => {
              const [key, direction] = next.split(" ");
              onChange({ sort: { key, direction } as DaySort });
            }}
          />
        </div>
      </div>
      {shown.length > 0 ? (
        <>
          <DayTable
            groups={groups}
            today={now.today}
            onOpen={openDay}
            sort={sort}
            onSort={(next) => onChange({ sort: next })}
          />
          <DayList groups={groups} onOpen={openDay} />
        </>
      ) : (
        <div className="card">
          {isLateOnly ? (
            <Empty
              icon="check"
              title="No late days"
              text="You were on time on every day in this period."
            >
              <Button onClick={() => onChange({ isLateOnly: false })}>Show all days</Button>
            </Empty>
          ) : (
            <Empty
              icon="file-text"
              title="No days here yet"
              text="Days show up after they happen."
            />
          )}
        </div>
      )}
    </>
  );
}
