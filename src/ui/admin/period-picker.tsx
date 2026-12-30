"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { type IsoDate, monthOf, monthsBetween } from "@/domain/calendar-date";
import { formatMonth, formatShortDate } from "@/domain/format";
import { Select } from "../parts/choices";
import { Field } from "../parts/field";
import { useLeave } from "../parts/use-leave";
import { isWhole } from "../reports/report-view";
import { monthPeriod, type Period } from "./period";

/** While someone types a date, each part of it is a change. The page waits for a pause. */
const TYPING_PAUSE = 700;

interface Dates {
  from: string;
  to: string;
}
type Edge = keyof Dates;
type Errors = Partial<Record<Edge, string>>;

/** What is wrong with each date. When the order is wrong, the date that was typed last says so. */
function findErrors(dates: Dates, typedLast: Edge, first: IsoDate, last: IsoDate): Errors {
  const check = (date: string) =>
    isWhole(date) && date >= first && date <= last
      ? undefined
      : `Use ${formatShortDate(first)} to ${formatShortDate(last)}`;
  const errors = { from: check(dates.from), to: check(dates.to) };
  if (errors.from || errors.to || dates.from <= dates.to) return errors;
  return typedLast === "from"
    ? { from: `Must be on or before ${formatShortDate(dates.to)}` }
    : { to: `Must be on or after ${formatShortDate(dates.from)}` };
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
  const [errors, setErrors] = useState<Errors>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  /* A link can open other dates while this page still holds typed ones. */
  const [shown, setShown] = useState(period);
  if (shown.from !== period.from || shown.to !== period.to) {
    setShown(period);
    if (typed && (typed.from !== period.from || typed.to !== period.to)) {
      setTyped(null);
      setErrors({});
    }
  }

  /* Wrong dates are not in the address. So they must go when this page is left, or opened again by its link. */
  const clear = () => {
    clearTimeout(timer.current);
    setTyped(null);
    setErrors({});
  };
  useLeave(clear);
  const clearLatest = useEffectEvent(clear);
  useEffect(() => {
    const onClick = ({ target }: MouseEvent) => {
      const link = target instanceof Element && target.closest("a");
      if (link && link.pathname === location.pathname) clearLatest();
    };
    addEventListener("click", onClick, true);
    return () => removeEventListener("click", onClick, true);
  }, []);

  const dates = typed ?? { from: period.from, to: period.to < today ? period.to : today };
  const isCustom = typed !== null || period.month === null;
  const check = (next: Dates, edge: Edge) => {
    const found = findErrors(next, edge, first, today);
    setErrors(found);
    return !found.from && !found.to;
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
