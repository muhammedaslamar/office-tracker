"use client";

import { useState } from "react";
import {
  addMonths,
  firstDayOf,
  type IsoDate,
  type IsoMonth,
  monthOf,
} from "@/domain/calendar-date";
import { firstDateOf } from "@/domain/day";
import { formatLongDate, formatMonth, formatShortDate, plural } from "@/domain/format";
import { type MonthSummary, summarizeMonth } from "@/domain/summary";
import { useAttendance } from "../attendance/provider";
import { Button, IconButton } from "../parts/button";
import { Empty } from "../parts/notice";
import { useMessages } from "../parts/toast";
import { useIsWide } from "../parts/use-is-wide";
import { useLeave } from "../parts/use-leave";
import { currentDraft, type DayDraft } from "./day-draft";
import { DayEditor } from "./day-editor";
import { useDayEditor } from "./day-editor-sheet";
import { MonthGrid } from "./month-grid";

/** Months after this one can be opened too, to plan leave. */
const MONTHS_AHEAD = 24;

interface View {
  month: IsoMonth | null;
  selected: IsoDate | null;
}
const START: View = { month: null, selected: null };

export function CalendarScreen() {
  const { me, now } = useAttendance();
  const { announce } = useMessages();
  const { openDay, offerDraft } = useDayEditor();
  const isWide = useIsWide();
  const [view, setView] = useState(START);
  const [typed, setTyped] = useState<DayDraft | null>(null);
  useLeave(() => {
    setView(START);
    setTyped(null);
  });

  const thisMonth = monthOf(now.today);
  const firstMonth = monthOf(me.joined);
  const month = view.month ?? thisMonth;
  const summary = summarizeMonth(me, month, now);
  const isEmpty = month < firstMonth;
  const selected = isWide && !isEmpty ? selectedDay() : null;

  function selectedDay(): IsoDate {
    if (view.selected && monthOf(view.selected) === month) return view.selected;
    if (month === thisMonth) return now.today;
    return firstDayOf(month);
  }

  /** Another day or month takes the place of a day that was being edited. */
  function show(next: View) {
    if (typed) offerDraft(typed, reopen);
    setTyped(null);
    setView(next);
  }
  function reopen(draft: DayDraft) {
    setView({ month: monthOf(draft.date), selected: draft.date });
    setTyped(draft);
  }
  function showMonth(next: IsoMonth) {
    show({ month: next, selected: null });
    announce(formatMonth(next));
  }
  function open(date: IsoDate) {
    if (!isWide) return openDay(date);
    if (date !== selected) show({ month, selected: date });
    document.getElementById("panel-title")?.focus({ preventScroll: true });
  }

  return (
    <div className="user-page">
      <header className="page-head calendar-head">
        <h1>{formatMonth(month)}</h1>
        <div className="calendar__move">
          {month !== thisMonth && <Button onClick={() => show(START)}>Today</Button>}
          <IconButton
            icon="chevron-left"
            label="Previous month"
            onClick={() => showMonth(addMonths(month, -1))}
          />
          <IconButton
            icon="chevron-right"
            label="Next month"
            disabled={month >= addMonths(thisMonth, MONTHS_AHEAD)}
            onClick={() => showMonth(addMonths(month, 1))}
          />
        </div>
        {!isEmpty && <p>{monthLine(summary, thisMonth)}</p>}
      </header>
      {isEmpty ? (
        <div className="card">
          <Empty
            icon="calendar"
            title={`No days in ${formatMonth(month)}`}
            text={`Your attendance starts on ${formatShortDate(firstDateOf(me))}.`}
          >
            <Button onClick={() => showMonth(firstMonth)}>Go to {formatMonth(firstMonth)}</Button>
          </Empty>
        </div>
      ) : (
        <div className="calendar">
          <MonthGrid summary={summary} today={now.today} selected={selected} onOpen={open} />
          {selected && (
            <section className="card card__body calendar__panel" aria-labelledby="panel-title">
              <h2 id="panel-title" tabIndex={-1}>
                {formatLongDate(selected)}
              </h2>
              <DayEditor
                draft={currentDraft(me, selected, typed)}
                onChange={setTyped}
                onSaved={() => setTyped(null)}
              />
            </section>
          )}
        </div>
      )}
    </div>
  );
}

function monthLine(summary: MonthSummary, thisMonth: IsoMonth): string {
  if (summary.month > thisMonth) return "You can mark leave ahead of time.";
  return [
    `${summary.used} of ${summary.limit} late minutes used`,
    plural(summary.leaveDays, "leave day"),
    summary.cuts.length > 0 && plural(summary.cuts.length, "half-day cut"),
  ]
    .filter(Boolean)
    .join(", ");
}
