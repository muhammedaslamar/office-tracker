"use client";

import { useRouter } from "next/navigation";
import { addMonths, firstDayOf } from "@/domain/calendar-date";
import type { Day } from "@/domain/day";
import {
  formatDate,
  formatLongDate,
  formatShortDate,
  formatTime,
  monthWord,
} from "@/domain/format";
import type { Minutes } from "@/domain/local-time";
import type { MonthSummary } from "@/domain/summary";
import { Button } from "../parts/button";
import { CutReason } from "../parts/notice";
import { Sheet } from "../parts/sheet";
import { ShiftLine } from "../parts/shift-line";
import { cssVariables, DayStatusMark, Meter } from "../parts/status";
import { firstNameOf } from "./parts";
import type { TodayRow } from "./today-rows";

/** One person today and this month, beside the table. */
export function PersonPanel({
  row: { person, day, summary, minutes },
  onClose,
}: {
  row: TodayRow;
  onClose: () => void;
}) {
  const router = useRouter();
  /* The open panel is one step of the Back button. The new page takes that step. */
  const openRecord = () => router.replace(`/admin/users/${person.id}`);
  const { month, left, limit, used, isLow, lateDays, cuts } = summary;
  return (
    <Sheet
      panel
      title={person.name}
      subtitle={formatLongDate(day.date)}
      onClose={onClose}
      foot={
        <Button kind="primary" onClick={openRecord}>
          Open full record
        </Button>
      }
    >
      <section className="stack">
        <div className="row">
          <h2>Today</h2>
          <DayStatusMark day={day} />
        </div>
        <TodayPart day={day} now={minutes} />
      </section>
      <section className="panel-part">
        <div className="row">
          <h2>Late minutes left</h2>
          <p>
            <b className={isLow ? "late-text" : "strong"}>{left} min</b>{" "}
            <span className="muted">of {limit}</span>
          </p>
        </div>
        <Meter summary={summary} />
        <p className="muted small">
          {used} min used. Resets {formatShortDate(firstDayOf(addMonths(month, 1)))}.
        </p>
      </section>
      <section className="panel-part">
        <div className="row">
          <h2>Late days in {monthWord(month)}</h2>
          <span className="muted">{lateDays}</span>
        </div>
        <LateBars summary={summary} />
      </section>
      {cuts.map((cut) => (
        <CutReason key={cut.date} cut={cut} who={firstNameOf(person.name)} />
      ))}
    </Sheet>
  );
}

function TodayPart({ day, now }: { day: Day; now: Minutes }) {
  if (day.in == null && (!day.shift || day.leave === "full"))
    return <p className="muted">No punches needed today.</p>;
  const time = (label: string, minutes?: Minutes) => (
    <div className="time">
      <span>
        <small>{label}</small>
        {minutes == null ? <span className="is-empty">Not yet</span> : <b>{formatTime(minutes)}</b>}
      </span>
    </div>
  );
  return (
    <>
      <ShiftLine day={day} now={day.in == null ? undefined : now} />
      <div className="times">
        {time("Punch in", day.in)}
        {time("Punch out", day.out)}
      </div>
    </>
  );
}

function LateBars({ summary }: { summary: MonthSummary }) {
  const late = summary.days.filter((day) => day.late > 0);
  if (!late.length) return <p className="muted">No late days this month.</p>;
  const most = Math.max(...late.map((day) => day.late));
  return (
    <ul className="late-bars">
      {late.map((day) => (
        <li key={day.date}>
          <span>{formatDate(day.date)}</span>
          <i style={cssVariables({ "--value": `${(day.late / most) * 100}%` })} />
          <span className="is-number">{day.late} min</span>
          {day.status === "cut" && <span className="problem-text small">Half-day cut</span>}
        </li>
      ))}
    </ul>
  );
}
