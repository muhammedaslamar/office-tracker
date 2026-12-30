import type { ReactNode } from "react";
import { monthOf } from "@/domain/calendar-date";
import { formatDate, monthWord } from "@/domain/format";
import type { HalfDayCut } from "@/domain/half-day-cuts";
import { Icon, type IconName } from "./icon";

export function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="notice">
      <Icon name="circle-alert" />
      <div className="notice__text">
        <b>{title}</b>
        {children && <p className="muted">{children}</p>}
      </div>
    </div>
  );
}

/** Why a day became a cut. `who` is a first name when an admin reads it. */
export function CutReason({ cut, who = "You" }: { cut: HalfDayCut; who?: string }) {
  return (
    <Notice title={`Half-day salary cut: ${formatDate(cut.date)}`}>
      {who} reached {cut.before} late minutes. The limit is {cut.limit}. The biggest late day,{" "}
      {cut.minutes} min, became a half-day cut.
      {cut.after > cut.limit && " That was still over the limit, so another day was cut too."}{" "}
      {cut.used} min now count in {monthWord(monthOf(cut.date))}.
    </Notice>
  );
}

export function Empty({
  icon,
  title,
  text,
  children,
}: {
  icon: IconName;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <Icon name={icon} />
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}
