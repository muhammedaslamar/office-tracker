import type { ComponentProps } from "react";
import { type IsoDate } from "@/domain/calendar-date";
import type { Day } from "@/domain/day";
import { dayLabel } from "@/domain/day-label";
import { formatDate, formatLongDate } from "@/domain/format";
import { classNames } from "../parts/class-names";
import { Icon } from "../parts/icon";

/** One day in one or two words. Narrow cells use the short ones. */
export function cellWords(day: Day): [short: string, long: string] {
  switch (day.status) {
    case "cut":
      return ["Cut", "Half-day cut"];
    case "missing":
      return day.in == null ? ["No in", "No punches"] : ["No out", "No punch-out"];
    case "late":
      return [`${day.late} min`, `${day.late} min late`];
    case "leave":
      return day.leave === "full" ? ["Leave", "Leave"] : ["½ leave", dayLabel(day)];
    case "off":
      return ["Off", "Week off"];
    case "holiday":
      return ["Holiday", "Holiday"];
    case "not-in":
      return ["Not in", "Not punched in"];
    default:
      return ["", ""];
  }
}

export function DayCell({
  day,
  today,
  isSelected = false,
  withName = false,
  ...props
}: {
  day: Day;
  today: IsoDate;
  isSelected?: boolean;
  /** The name of the weekday above the number. */
  withName?: boolean;
} & ComponentProps<"button">) {
  const isToday = day.date === today;
  const [short, long] = cellWords(day);
  const label = [
    formatLongDate(day.date),
    isToday && "today",
    isSelected && "selected",
    dayLabel(day),
    day.status === "cut" && `${day.late} min late`,
    day.edited && "edited later",
  ];
  return (
    <button
      type="button"
      className={classNames("day", `day--${day.status}`, isSelected && "is-selected")}
      aria-current={isToday ? "date" : undefined}
      data-date={day.date}
      {...props}
    >
      <span className="sr-only">{label.filter(Boolean).join(", ")}</span>
      {withName && (
        <span className="day__name" aria-hidden="true">
          {formatDate(day.date).slice(0, 3)}
        </span>
      )}
      <span className="day__number" aria-hidden="true">
        {Number(day.date.slice(8))}
        {day.edited && (
          <span className="day__edited">
            <Icon name="pencil" small />
          </span>
        )}
      </span>
      <span className="day__word" aria-hidden="true">
        {day.status === "ontime" ? (
          <>
            <Icon name="check" small />
            <span className="day__long">On time</span>
          </>
        ) : (
          <>
            <span className="day__short">{short}</span>
            <span className="day__long">{long}</span>
          </>
        )}
      </span>
    </button>
  );
}
