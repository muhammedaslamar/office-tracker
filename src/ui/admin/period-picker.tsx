"use client";

import { useEffect, useRef, useState } from "react";
import { type IsoDate, monthOf, monthsBetween } from "@/domain/calendar-date";
import { formatMonth, formatShortDate } from "@/domain/format";
import { Select } from "../parts/choices";
import { Field } from "../parts/field";
import { isWhole } from "../reports/report-view";
import { monthPeriod, type Period } from "./period";

/** While someone types a date, each part of it is a change. The page waits for a pause. */
const TYPING_PAUSE = 700;

interface Dates {
  from: string;
  to: string;
}
type Edge = keyof Dates;

function findError(dates: Dates, edge: Edge, first: IsoDate, last: IsoDate): string | undefined {
  const isAllowed = (date: string) => isWhole(date) && date >= first && date <= last;
  if (!isAllowed(dates[edge])) return `Use ${formatShortDate(first)} to ${formatShortDate(last)}`;
  const other = edge === "from" ? dates.to : dates.from;
  if (!isAllowed(other) || dates.from <= dates.to) return undefined;
  return edge === "from"
    ? `Must be on or before ${formatShortDate(dates.to)}`
    : `Must be on or after ${formatShortDate(dates.from)}`;
}

/**
 * The month select and the custom dates of the admin pages. They stand in two places of a toolbar, so
 * this gives both parts. `isWrong`: results of other dates must not stay beside a wrong date.
 */
export function usePeriodPicker({
  id,
  period,
  first,
  today,
  onChange,
}: {
  id: string;
  period: Period;
  first: IsoDate;
  today: IsoDate;
  onChange: (period: Period) => void;
}) {
  const [typed, setTyped] = useState<Dates | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Edge, string>>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const dates = typed ?? { from: period.from, to: period.to < today ? period.to : today };
  const isCustom = typed !== null || period.month === null;
  const check = (next: Dates, edge: Edge) => {
    const error = findError(next, edge, first, today);
    const other: Edge = edge === "from" ? "to" : "from";
    const isOtherWrong = Boolean(error) || Boolean(findError(next, other, first, today));
    setErrors({ ...(isOtherWrong && errors[other] && { [other]: errors[other] }), [edge]: error });
    return !isOtherWrong;
  };

  function type(edge: Edge, value: string) {
    const next = { ...dates, [edge]: value };
    setTyped(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (check(next, edge)) onChange({ month: null, ...next });
    }, TYPING_PAUSE);
  }

  function choose(value: string) {
    clearTimeout(timer.current);
    setErrors({});
    if (value === "custom") return setTyped(dates);
    setTyped(null);
    onChange(monthPeriod(value));
  }

  const months = monthsBetween(monthOf(first), monthOf(today)).reverse();
  const select = (
    <Select
      id={`${id}-month`}
      label="Period"
      hideLabel
      options={[
        ...months.map((month) => [month, formatMonth(month)] as const),
        ["custom", "Custom dates"],
      ]}
      value={isCustom ? "custom" : period.month!}
      onChange={choose}
    />
  );
  const field = (edge: Edge, label: string) => (
    <Field
      id={`${id}-${edge}`}
      type="date"
      label={label}
      min={first}
      max={today}
      value={dates[edge]}
      onChange={(event) => type(edge, event.target.value)}
      onBlur={() => check(dates, edge)}
      error={errors[edge]}
    />
  );
  const fields = isCustom && (
    <div className="period-dates">
      {field("from", "From")}
      {field("to", "To")}
    </div>
  );
  return { select, fields, isWrong: Boolean(errors.from || errors.to) };
}
