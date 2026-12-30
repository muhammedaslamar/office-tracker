"use client";

import { type ReactNode, useCallback, useEffect, useRef } from "react";
import type { Day } from "@/domain/day";
import { dayWord } from "@/domain/day-label";
import { formatShortDate, formatTime } from "@/domain/format";
import { type Minutes, MINUTES_IN_DAY } from "@/domain/local-time";
import type { ShiftTimes } from "@/domain/schedule";
import type { MonthSummary } from "@/domain/summary";
import { type Option, Select } from "../parts/choices";
import { Icon } from "../parts/icon";
import { Avatar, Meter, Status } from "../parts/status";
import type { Sort } from "../parts/table-head";
import { useMessages } from "../parts/toast";

/* Small parts that every admin page shares. */

/** Empty cells stay empty on screen, but a screen reader says that there is nothing. */
export const None = () => <span className="sr-only">None</span>;
export const TimeOrNone = ({ time }: { time?: Minutes }) =>
  time == null ? <None /> : formatTime(time);
export const CountOrNone = ({ count, unit = "" }: { count: number; unit?: string }) =>
  count ? `${count}${unit}` : <None />;

export function ShiftText({ shift }: { shift: ShiftTimes | null }) {
  if (!shift) return "Day off";
  return (
    <>
      {formatTime(shift.start)} to {formatTime(shift.end)}
      {shift.end > MINUTES_IN_DAY && <span className="muted"> next day</span>}
    </>
  );
}

export function punchText(day: Day): string {
  if (day.in == null) return "No punches";
  if (day.out == null) return `In ${formatTime(day.in)}`;
  return `${formatTime(day.in)} to ${formatTime(day.out)}`;
}

export const EditedMark = ({ day }: { day: Day }) =>
  day.edited && (
    <span className="edited">
      <Icon name="pencil" small />
      Edited {formatShortDate(day.edited)}
    </span>
  );

/** The late minutes have their own column, so the status is only a word. */
export const DayWord = ({ day }: { day: Day }) => (
  <Status status={day.status}>{dayWord(day)}</Status>
);

export const StatusAndEdit = ({ day }: { day: Day }) => (
  <div className="status-cell">
    <DayWord day={day} />
    <EditedMark day={day} />
  </div>
);

export const PersonLabel = ({ name }: { name: string }) => (
  <>
    <Avatar name={name} />
    <span>{name}</span>
  </>
);

export const LeftCell = ({ summary }: { summary: MonthSummary }) => (
  <div className="left-cell">
    <Meter summary={summary} small />
    <span className={summary.isLow ? "late-text" : undefined}>
      {summary.left} min<span className="phone-only"> left</span>
    </span>
  </div>
);

export const AccountStatus = ({ isActive }: { isActive: boolean }) => (
  <Status status={isActive ? "ontime" : "off"}>{isActive ? "Active" : "Disabled"}</Status>
);

export const firstNameOf = (name: string) => name.trim().split(/\s+/)[0];

/** Phones have no table head, so sorting is a select there. The keys look like "late:descending". */
export function PhoneSort({
  id,
  options,
  sort,
  onChange,
}: {
  id: string;
  options: readonly Option[];
  sort: Sort;
  onChange: (sort: Sort) => void;
}) {
  const value = `${sort.key}:${sort.direction}`;
  const isKnown = options.some(([key]) => key === value);
  return (
    <div className="phone-only">
      <Select
        id={id}
        label="Sort"
        hideLabel
        options={isKnown ? options : [[value, "Sorted by column"], ...options]}
        value={value}
        onChange={(next) => {
          const [key, direction] = next.split(":");
          onChange({ key, direction: direction as Sort["direction"] });
        }}
      />
    </div>
  );
}

/** Reads out how many rows are left, after the typing stops. */
export function useCountMessage(text: string) {
  const { announce } = useMessages();
  const isFirst = useRef(true);
  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    const timer = setTimeout(() => announce(text), 400);
    return () => clearTimeout(timer);
  }, [text, announce]);
}

export function AdminHead({
  title,
  text,
  extra,
  children,
}: {
  title: string;
  text?: string;
  extra?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="page-head">
      <div className="page-title">
        <h1>{title}</h1>
        {text && <p>{text}</p>}
        {extra}
      </div>
      {children}
    </header>
  );
}

/** Puts the focus on a field after a button that is gone, such as "Clear filters". */
export const useFocusOn = () =>
  useCallback(
    (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus()),
    [],
  );
