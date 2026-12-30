"use client";

import type { KeyboardEvent, ReactNode } from "react";
import {
  addDays,
  firstDayOf,
  type IsoDate,
  monthOf,
  WEEKDAYS,
  weekdayOf,
} from "@/domain/calendar-date";
import type { Day } from "@/domain/day";
import type { MonthSummary } from "@/domain/summary";
import { WEEKDAY_NAMES } from "@/domain/format";
import { Icon } from "../parts/icon";
import { cellWords, DayCell } from "./day-cell";

const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/** One month. It is one stop for the Tab key, and the arrow keys move between the days. */
export function MonthGrid({
  summary,
  today,
  selected,
  onOpen,
}: {
  summary: MonthSummary;
  today: IsoDate;
  selected: IsoDate | null;
  onOpen: (date: IsoDate) => void;
}) {
  const { month, days } = summary;
  const before = WEEKDAYS.indexOf(weekdayOf(firstDayOf(month)));
  const after = (7 - ((before + days.length) % 7)) % 7;
  const stop = selected ?? (monthOf(today) === month ? today : firstDayOf(month));

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = ARROWS[event.key];
    const from = (event.target as HTMLElement).dataset.date;
    if (!step || !from) return;
    event.preventDefault();
    const next = event.currentTarget.querySelector<HTMLElement>(
      `[data-date="${addDays(from, step)}"]`,
    );
    next?.focus();
  }

  return (
    <section className="card calendar__month" aria-label="Days">
      <div className="calendar__names" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{WEEKDAY_NAMES[day].slice(0, 3)}</span>
        ))}
      </div>
      <div className="calendar__grid" onKeyDown={move}>
        <Blanks count={before} />
        {days.map((day) => (
          <DayCell
            key={day.date}
            day={day}
            today={today}
            isSelected={day.date === selected}
            tabIndex={day.date === stop ? 0 : -1}
            onClick={() => onOpen(day.date)}
          />
        ))}
        <Blanks count={after} />
      </div>
      <MonthKey days={days} />
    </section>
  );
}

const Blanks = ({ count }: { count: number }) =>
  Array.from({ length: count }, (_, index) => (
    <span key={`blank-${index}`} className="day-blank" />
  ));

/** Explains the words that are on screen. Wide cells spell out everything but the edited mark. */
function MonthKey({ days }: { days: Day[] }) {
  const find = (test: (day: Day) => boolean) => days.find(test);
  const items: { key: string; isShort?: boolean; text: ReactNode }[] = [];

  if (find((day) => day.status === "ontime"))
    items.push({
      key: "ontime",
      isShort: true,
      text: (
        <>
          <Icon name="check" small />
          On time
        </>
      ),
    });
  const late = find((day) => day.status === "late");
  if (late)
    items.push({
      key: "late",
      isShort: true,
      text: (
        <>
          <span className="late-text">{late.late} min</span>
          Minutes late
        </>
      ),
    });
  const problems: [string, Day | undefined, string][] = [
    ["no-out", find((day) => day.status === "missing" && day.in != null), "No punch-out"],
    ["no-in", find((day) => day.status === "missing" && day.in == null), "No punches"],
    ["cut", find((day) => day.status === "cut"), "Half-day salary cut"],
  ];
  for (const [key, day, text] of problems) {
    if (!day) continue;
    items.push({
      key,
      isShort: true,
      text: (
        <>
          <span className="problem-text">{cellWords(day)[0]}</span>
          {text}
        </>
      ),
    });
  }
  if (find((day) => day.edited != null))
    items.push({
      key: "edited",
      text: (
        <>
          <Icon name="pencil" small />
          Edited later
        </>
      ),
    });

  if (!items.length) return null;
  return (
    <ul className="calendar__key" aria-label="What the marks mean">
      {items.map(({ key, isShort, text }) => (
        <li key={key} className={isShort ? "is-short" : undefined}>
          {text}
        </li>
      ))}
    </ul>
  );
}
