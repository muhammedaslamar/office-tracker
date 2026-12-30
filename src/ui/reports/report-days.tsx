"use client";

import type { IsoDate } from "@/domain/calendar-date";
import type { Day } from "@/domain/day";
import { formatDate, formatTime } from "@/domain/format";
import { dayColumns, DayRow } from "../calendar/day-table";
import { DayStatusMark } from "../parts/status";
import { TableHead } from "../parts/table-head";
import { changeDaySort, type DaySort, describeDates, type Group } from "./report-view";

interface Props {
  groups: Group[];
  today: IsoDate;
  onOpen: (date: IsoDate) => void;
}

export function DayTable({
  groups,
  today,
  onOpen,
  sort,
  onSort,
}: Props & { sort: DaySort; onSort: (sort: DaySort) => void }) {
  return (
    <div className="card report-table">
      <table className="table">
        <TableHead
          columns={dayColumns("Date", ["date", "late"])}
          sort={sort}
          onSort={(key) => onSort(changeDaySort(sort, key as DaySort["key"]))}
        />
        {groups.map((group) => (
          <tbody key={group.key}>
            {group.title && (
              <tr className="is-week">
                <th scope="rowgroup" colSpan={5}>
                  {group.title}
                  {group.late > 0 && (
                    <span className="muted">
                      , {group.late} min late
                      {group.cut > 0 && `, ${group.cut} min removed by a cut`}
                    </span>
                  )}
                </th>
              </tr>
            )}
            {group.rows.map(({ day, off }) =>
              off ? (
                <tr key={off[0].date} className="is-quiet">
                  <td>{describeDates(off)}</td>
                  <td />
                  <td />
                  <td />
                  <td>
                    <DayStatusMark day={off[0]} />
                  </td>
                </tr>
              ) : (
                <DayRow key={day.date} day={day} today={today} onOpen={onOpen} />
              ),
            )}
          </tbody>
        ))}
      </table>
    </div>
  );
}

function punchText(day: Day): string {
  if (day.in == null) return "";
  if (day.out == null) return `In ${formatTime(day.in)}`;
  return `${formatTime(day.in)} to ${formatTime(day.out)}`;
}

export function DayList({ groups, onOpen }: Omit<Props, "today">) {
  return (
    <div className="report-list">
      {groups.map((group) => (
        <section key={group.key}>
          {group.title && <h3>{group.title}</h3>}
          <ul className="card">
            {group.rows.map(({ day, off }) =>
              off ? (
                <li key={off[0].date} className="list-row is-quiet">
                  <span className="list-row__main">{describeDates(off)}</span>
                  <span>Week off</span>
                </li>
              ) : (
                <li key={day.date}>
                  <DayButton day={day} onOpen={onOpen} />
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

function DayButton({ day, onOpen }: { day: Day; onOpen: (date: IsoDate) => void }) {
  const details = [
    punchText(day),
    day.status === "cut" && `${day.late} min late`,
    day.edited && "edited",
  ];
  const text = details.filter(Boolean).join(", ");
  return (
    <button type="button" className="list-row" onClick={() => onOpen(day.date)}>
      <span className="list-row__main">
        <b className="strong">{formatDate(day.date)}</b>
        {text && <small>{text}</small>}
      </span>
      <DayStatusMark day={day} />
    </button>
  );
}
