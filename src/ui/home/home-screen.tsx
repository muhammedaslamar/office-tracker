"use client";

import { useState } from "react";
import { monthOf } from "@/domain/calendar-date";
import { formatLongDate } from "@/domain/format";
import { summarizeMonth } from "@/domain/summary";
import { useAttendance } from "../attendance/provider";
import { Button } from "../parts/button";
import { Icon } from "../parts/icon";
import { CutReason } from "../parts/notice";
import { useLeave } from "../parts/use-leave";
import { LateCard } from "./late-card";
import { LeaveSheet } from "./leave-sheet";
import { TodayCard } from "./today-card";
import { WeekCard } from "./week-card";

export function HomeScreen() {
  const { me, now } = useAttendance();
  const [isMarkingLeave, setMarkingLeave] = useState(false);
  useLeave(() => setMarkingLeave(false));
  const openLeave = () => setMarkingLeave(true);

  const summary = summarizeMonth(me, monthOf(now.today), now);
  const today = summary.days.find((day) => day.date === now.today)!;
  return (
    <div className="user-page user-page--home">
      <header className="page-head">
        <h1>{formatLongDate(now.today)}</h1>
        {/* Computers get this button. Phones get the row at the end. */}
        <Button icon="calendar-plus" onClick={openLeave}>
          Mark leave
        </Button>
      </header>
      <div className="home">
        <TodayCard day={today} onLeave={openLeave} />
        <LateCard summary={summary} />
        <WeekCard summary={summary} />
        {summary.cuts.length > 0 && (
          <section className="stack home__cuts" aria-label="Half-day cuts this month">
            {summary.cuts.map((cut) => (
              <CutReason key={cut.date} cut={cut} />
            ))}
          </section>
        )}
        <div className="card home__leave">
          <button type="button" className="list-row" onClick={openLeave}>
            <Icon name="calendar-plus" />
            <span className="list-row__main">Mark a leave day</span>
            <Icon name="chevron-right" small />
          </button>
        </div>
      </div>
      {isMarkingLeave && <LeaveSheet onClose={() => setMarkingLeave(false)} />}
    </div>
  );
}
