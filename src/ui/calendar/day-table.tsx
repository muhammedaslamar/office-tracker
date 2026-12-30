import type { IsoDate } from "@/domain/calendar-date";
import type { Day } from "@/domain/day";
import { formatDate, formatShortDate, formatTime } from "@/domain/format";
import { type Minutes, MINUTES_IN_DAY } from "@/domain/local-time";
import { classNames } from "../parts/class-names";
import { DayStatusMark, Status } from "../parts/status";
import type { Column } from "../parts/table-head";

/** The table of days on Home and in Reports. */
export const dayColumns = (dateLabel: string, sortable: string[] = []): Column[] =>
  [
    { key: "date", label: dateLabel },
    { key: "in", label: "Punch in", isNumber: true },
    { key: "out", label: "Punch out", isNumber: true },
    { key: "late", label: "Late", isNumber: true },
    { key: "status", label: "Status" },
  ].map((column) => ({ ...column, canSort: sortable.includes(column.key) }));

function PunchTime({ day, time, today }: { day: Day; time?: Minutes; today: IsoDate }) {
  if (time != null)
    return (
      <>
        {formatTime(time)}
        {time >= MINUTES_IN_DAY && <span className="muted"> next day</span>}
      </>
    );
  const needsPunch = !["leave", "holiday", "off", "upcoming"].includes(day.status);
  if (day.in == null && !needsPunch) return null;
  return <span className="muted">{day.date === today ? "Not yet" : "None"}</span>;
}

/** One day. The whole row opens the day, and the button does the same for the keyboard. */
export function DayRow({
  day,
  today,
  markToday = false,
  onOpen,
}: {
  day: Day;
  today: IsoDate;
  markToday?: boolean;
  onOpen: (date: IsoDate) => void;
}) {
  const isToday = markToday && day.date === today;
  return (
    <tr
      className={classNames("is-link", ["off", "upcoming"].includes(day.status) && "is-quiet")}
      onClick={() => onOpen(day.date)}
    >
      <td>
        <button type="button" className="report-date" aria-current={isToday ? "date" : undefined}>
          {formatDate(day.date)}
        </button>
        {isToday && <span className="today-mark">Today</span>}
      </td>
      <td className="is-number">
        <PunchTime day={day} time={day.in} today={today} />
      </td>
      <td className="is-number">
        <PunchTime day={day} time={day.out} today={today} />
      </td>
      <td className="is-number">{day.late > 0 && `${day.late} min`}</td>
      <td>
        {day.status === "upcoming" ? (
          <span className="sr-only">To come</span>
        ) : day.status === "late" ? (
          <Status status="late">Late</Status>
        ) : (
          <DayStatusMark day={day} />
        )}
        {day.edited && <span className="report-edited">Edited {formatShortDate(day.edited)}</span>}
      </td>
    </tr>
  );
}
