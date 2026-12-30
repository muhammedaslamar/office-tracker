"use client";

import { addDays, datesBetween, monthOf, weekStartOf } from "@/domain/calendar-date";
import { readDay } from "@/domain/day";
import { formatDate } from "@/domain/format";
import { type MonthSummary, summarizeMonth } from "@/domain/summary";
import { useAttendance } from "../attendance/provider";
import { DayCell } from "../calendar/day-cell";
import { useDayEditor } from "../calendar/day-editor-sheet";
import { dayColumns, DayRow } from "../calendar/day-table";
import { Button } from "../parts/button";
import { Icon } from "../parts/icon";
import { TableHead } from "../parts/table-head";

/** Phones and tablets show the strip. Computers have room for a table with the times. */
export function WeekCard({ summary }: { summary: MonthSummary }) {
  const { me, now } = useAttendance();
  const { openDay } = useDayEditor();
  const monday = weekStartOf(now.today);
  const sunday = addDays(monday, 6);
  /* A week can touch two months, and a half-day cut is known only for a whole month. */
  const months = [monthOf(monday), monthOf(sunday)].map((month) =>
    month === summary.month ? summary : summarizeMonth(me, month, now),
  );
  const days = datesBetween(monday, sunday).map(
    (date) =>
      months.flatMap((month) => month.days).find((day) => day.date === date) ??
      readDay(me, date, now),
  );
  return (
    <section className="card week" aria-labelledby="week-title">
      <h2 id="week-title">This week</h2>
      <div className="week__days">
        {days.map((day) => (
          <DayCell
            key={day.date}
            day={day}
            today={now.today}
            withName
            onClick={() => openDay(day.date)}
          />
        ))}
      </div>
      <div className="week__table">
        <table className="table">
          <caption className="sr-only">Punch times this week</caption>
          <TableHead columns={dayColumns("Day")} />
          <tbody>
            {days.map((day) => (
              <DayRow key={day.date} day={day} today={now.today} markToday onOpen={openDay} />
            ))}
          </tbody>
        </table>
      </div>
      <MissingRow summary={summary} />
    </section>
  );
}

function MissingRow({ summary }: { summary: MonthSummary }) {
  const { openDay } = useDayEditor();
  const missing = summary.days.filter((day) => day.status === "missing");
  if (!missing.length) return null;
  const [first] = missing;
  const isOne = missing.length === 1;
  const what = first.in == null ? "no punches" : "no punch-out";
  return (
    <div className="week__alert">
      <Icon name="circle-alert" />
      <p>
        {isOne
          ? `${formatDate(first.date)} has ${what}`
          : `${missing.length} days need a punch time`}
      </p>
      <Button kind="text" onClick={() => openDay(first.date, first.in == null ? "in" : "out")}>
        {isOne ? "Add" : "Review"}
      </Button>
    </div>
  );
}
