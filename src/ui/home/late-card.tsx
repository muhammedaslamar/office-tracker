"use client";

import { addDays, addMonths, firstDayOf, monthOf } from "@/domain/calendar-date";
import { formatDate, formatShortDate, formatTime, monthWord, plural } from "@/domain/format";
import { findSafeArrival } from "@/domain/safe-arrival";
import type { MonthSummary } from "@/domain/summary";
import { useAttendance } from "../attendance/provider";
import { Meter } from "../parts/status";

export function LateCard({ summary }: { summary: MonthSummary }) {
  const { month, left, limit, used, cuts, lateDays } = summary;
  const usage = cuts.length
    ? `${used} used after ${plural(cuts.length, "half-day cut")}`
    : used
      ? `${used} used on ${plural(lateDays, "late day")}`
      : "None used this month";
  return (
    <section className="card" aria-labelledby="late-title">
      <div className="card__body late">
        <div className="row">
          <h2 id="late-title">Late minutes left</h2>
          <span className="muted">Resets {formatShortDate(firstDayOf(addMonths(month, 1)))}</span>
        </div>
        <p className="late__number">
          <b>{left}</b> of {limit} min
        </p>
        <Meter summary={summary} />
        <p className="muted">{usage}</p>
      </div>
      <SafeArrivalRow summary={summary} />
    </section>
  );
}

function SafeArrivalRow({ summary }: { summary: MonthSummary }) {
  const { me, now } = useAttendance();
  const safe = findSafeArrival(me, now);
  if (!safe) return null;
  const isToday = safe.date === now.today;
  if (isToday && now.minutes > safe.time)
    return (
      <div className="safe">
        <p>
          Safe time today was {formatTime(safe.time)}
          <small>Arriving now goes over your limit.</small>
        </p>
      </div>
    );

  const month = monthOf(safe.date);
  const name = isToday
    ? "Today"
    : safe.date === addDays(now.today, 1)
      ? "Tomorrow"
      : formatDate(safe.date);
  const whichMinutes = month === summary.month ? "minutes left" : `minutes for ${monthWord(month)}`;
  return (
    <div className="safe">
      <p>
        {name}, safe to arrive by
        <small>
          {safe.left
            ? `This uses all ${safe.left} ${whichMinutes}.`
            : "You have no late minutes left."}
        </small>
      </p>
      <b>{formatTime(safe.time)}</b>
    </div>
  );
}
