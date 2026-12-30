import type { CSSProperties, ReactNode } from "react";
import type { Day, DayStatus } from "@/domain/day";
import { dayLabel } from "@/domain/day-label";
import type { MonthSummary } from "@/domain/summary";
import { classNames } from "./class-names";

/** A CSS variable that sets the size of a bar. */
export const cssVariables = (values: Record<`--${string}`, string | number>) =>
  values as CSSProperties;

export function Status({ status, children }: { status: DayStatus; children: ReactNode }) {
  return <span className={`status status--${status}`}>{children}</span>;
}

export function DayStatusMark({ day }: { day: Day }) {
  return <Status status={day.status}>{dayLabel(day)}</Status>;
}

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  const letters = name
    .trim()
    .split(/\s+/)
    .map((part) => [...part][0]);
  const initials = letters.length > 1 ? `${letters[0]}${letters.at(-1)}` : letters[0];
  return (
    <span className={classNames("avatar", large && "avatar--large")} aria-hidden="true">
      {initials}
    </span>
  );
}

/** How many late minutes are left. */
export function Meter({ summary, small = false }: { summary: MonthSummary; small?: boolean }) {
  const { left, limit, isLow } = summary;
  const share = Math.max(0, (left / limit) * 100);
  return (
    <div
      className={classNames("meter", small && "meter--small", isLow && "meter--low")}
      role="img"
      aria-label={`${left} of ${limit} late minutes left`}
    >
      <i style={cssVariables({ "--value": `${share}%` })} />
    </div>
  );
}
