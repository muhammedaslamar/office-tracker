import type { ReactNode } from "react";
import type { PersonNow } from "@/application/admin-people";
import { firstDayOf, type IsoMonth, WEEKDAYS, weekdayOf } from "@/domain/calendar-date";
import type { Day, DayStatus } from "@/domain/day";
import { dayLabel } from "@/domain/day-label";
import { formatDate, formatMonth, WEEKDAY_NAMES } from "@/domain/format";
import { summarizeMonth } from "@/domain/summary";
import { cellWords } from "../calendar/day-cell";
import { classNames } from "../parts/class-names";
import { Icon } from "../parts/icon";

const PROBLEMS: DayStatus[] = ["cut", "missing", "not-in"];

function Mark({ day }: { day: Day }) {
  if (day.status === "ontime") return <Icon name="check" small />;
  const [word] = cellWords(day);
  if (day.status === "late") return <span className="late-text">{word}</span>;
  return PROBLEMS.includes(day.status) ? <span className="problem-text">{word}</span> : word;
}

/** What the marks mean, only for marks that are on screen. */
const KEY: [DayStatus, ReactNode][] = [
  ["ontime", "On time"],
  ["late", "Minutes late"],
  ["cut", "Half-day salary cut"],
  ["missing", "Missing punch"],
];

/** A small month with the same marks as the user app. */
export function MiniMonth({ one: { person, now }, month }: { one: PersonNow; month: IsoMonth }) {
  const { days } = summarizeMonth(person, month, now);
  const start = WEEKDAYS.indexOf(weekdayOf(firstDayOf(month))) + 1;
  return (
    <section className="card side-card">
      <h2>{formatMonth(month)}</h2>
      <div className="mini-week" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{WEEKDAY_NAMES[day].slice(0, 3)}</span>
        ))}
      </div>
      <ol className="mini-month">
        {days.map((day, index) => (
          <li
            key={day.date}
            style={index === 0 ? { gridColumnStart: start } : undefined}
            className={classNames(
              day.date === now.today && "is-today",
              day.date > now.today && "is-ahead",
            )}
          >
            <span className="sr-only">
              {formatDate(day.date)}: {dayLabel(day)}
              {day.edited && ", edited later"}
            </span>
            <span aria-hidden="true">
              <b>{Number(day.date.slice(8))}</b>
              {day.edited && <Icon name="pencil" small />}
              <small>
                <Mark day={day} />
              </small>
            </span>
          </li>
        ))}
      </ol>
      <ul className="mini-key" aria-label="Key">
        {KEY.map(([status, text]) => {
          const example = days.find((day) => day.status === status);
          return (
            example && (
              <li key={status}>
                <Mark day={example} /> {text}
              </li>
            )
          );
        })}
        {days.some((day) => day.edited) && (
          <li>
            <Icon name="pencil" small /> Edited later
          </li>
        )}
      </ul>
    </section>
  );
}
