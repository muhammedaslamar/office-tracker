"use client";

import Link from "next/link";
import { type ReactNode, useState, useTransition } from "react";
import { logOut } from "@/app/actions/account";
import { removeSpecialDay } from "@/app/actions/attendance";
import * as rules from "@/application/schedule";
import { type IsoDate, monthOf, WEEKDAYS } from "@/domain/calendar-date";
import { describeWeek, formatDate, formatTime, WEEKDAY_NAMES } from "@/domain/format";
import { MINUTES_IN_DAY } from "@/domain/local-time";
import { limitFor, type SpecialDay, type Week } from "@/domain/schedule";
import { firstOpenDate } from "@/domain/work-date";
import { useAttendance } from "../attendance/provider";
import { IconButton } from "../parts/button";
import { Icon, type IconName } from "../parts/icon";
import { useLeave } from "../parts/use-leave";
import { NameSheet, PasswordSheet, RecoveryCodeSheet } from "./account-sheets";
import { SpecialDaySheet } from "./special-day-sheet";
import { LimitSheet, ShiftSheet } from "./work-sheets";

const SHEETS = {
  shift: ShiftSheet,
  limit: LimitSheet,
  special: SpecialDaySheet,
  name: NameSheet,
  password: PasswordSheet,
  code: RecoveryCodeSheet,
};

/** Phones have no side menu, so an admin gets the way to the admin panel here. */
export function SettingsScreen({ isAdmin }: { isAdmin: boolean }) {
  const { me, now } = useAttendance();
  const [open, setOpen] = useState<keyof typeof SHEETS | null>(null);
  const [isLeaving, startTransition] = useTransition();
  useLeave(() => setOpen(null));
  const OpenSheet = open && SHEETS[open];
  const limit = limitFor(me.schedule, monthOf(firstOpenDate(now)));

  return (
    <div className="user-page">
      <header className="page-head">
        <h1>Settings</h1>
      </header>
      <div className="settings">
        <Group
          id="settings-work"
          title="Working hours"
          text="Late minutes are counted from your shift start."
        >
          <ul className="card">
            <Row
              icon="clock"
              label="Shift"
              lines={describeShift(me.schedule.shifts.at(-1)!.week)}
              onOpen={() => setOpen("shift")}
            />
            <Row
              icon="chart-no-axes-column"
              label="Monthly late limit"
              lines={[`${limit} minutes`]}
              onOpen={() => setOpen("limit")}
            />
          </ul>
        </Group>
        <Group
          id="settings-dates"
          title="Holidays and special dates"
          text="Days that differ from your normal week."
        >
          <SpecialDays onAdd={() => setOpen("special")} />
        </Group>
        <Group id="settings-account" title="Account" text="Your admin can see your attendance.">
          <ul className="card">
            {isAdmin && (
              <li>
                <Link className="list-row" href="/admin">
                  <Icon name="users" />
                  <span className="list-row__main">
                    <span className="strong">Admin panel</span>
                    <small>Attendance and accounts of everyone</small>
                  </span>
                  <Icon name="chevron-right" small />
                </Link>
              </li>
            )}
            <Row
              icon="user-check"
              label="Name and username"
              lines={[me.name, me.username]}
              onOpen={() => setOpen("name")}
            />
            <Row icon="lock" label="Change password" onOpen={() => setOpen("password")} />
            <Row
              icon="key-round"
              label="New recovery code"
              lines={["Use it if you forget your password"]}
              onOpen={() => setOpen("code")}
            />
            <li>
              <button
                type="button"
                className="list-row"
                aria-busy={isLeaving || undefined}
                onClick={() => startTransition(() => logOut())}
              >
                <Icon name="log-out" />
                <span className="list-row__main strong">Log out</span>
              </button>
            </li>
          </ul>
        </Group>
      </div>
      {OpenSheet && <OpenSheet onClose={() => setOpen(null)} />}
    </div>
  );
}

function Group({
  id,
  title,
  text,
  children,
}: {
  id: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <section className="settings-group" aria-labelledby={id}>
      <div className="settings-group__head">
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
      </div>
      {children}
    </section>
  );
}

function Row({
  icon,
  label,
  lines = [],
  onOpen,
}: {
  icon: IconName;
  label: string;
  lines?: string[];
  onOpen: () => void;
}) {
  return (
    <li>
      <button type="button" className="list-row" onClick={onOpen}>
        <Icon name={icon} />
        <span className="list-row__main">
          <span className="strong">{label}</span>
          {lines.map((line) => (
            <small key={line}>{line}</small>
          ))}
        </span>
        <Icon name="chevron-right" small />
      </button>
    </li>
  );
}

function describeShift(week: Week): string[] {
  const off = WEEKDAYS.filter((day) => !week[day]).map((day) => WEEKDAY_NAMES[day].slice(0, 3));
  const work = describeWeek(week).filter((group) => group.text !== "Week off");
  return [
    ...work.map((group) => `${group.days}, ${group.text}`),
    off.length ? `Week off: ${off.join(", ")}` : "No week off",
  ];
}

function describeSpecialDay(day: SpecialDay): string {
  if (day.kind === "week-off") return "Week off";
  if (day.kind === "holiday") return `Holiday: ${day.name}`;
  const nextDay = day.end > MINUTES_IN_DAY ? ", ends next day" : "";
  return `${formatTime(day.start)} to ${formatTime(day.end)}${nextDay}`;
}

function SpecialDays({ onAdd }: { onAdd: () => void }) {
  const { me, change } = useAttendance();
  const days = Object.entries(me.schedule.specialDays).sort(([a], [b]) => a.localeCompare(b));
  const remove = (date: IsoDate) =>
    change({
      decide: (person) => rules.removeSpecialDay(person, date),
      send: () => removeSpecialDay(date),
      message: `${formatDate(date)} removed`,
      short: "Removed",
      focusAfter: ".special .icon-button, .settings-add",
    });
  return (
    <ul className="card">
      {days.map(([date, day]) => (
        <li key={date} className="list-row special">
          <span className="list-row__main">
            <span className="strong">{formatDate(date)}</span>
            <small>{describeSpecialDay(day)}</small>
          </span>
          <IconButton
            icon="trash-2"
            label={`Remove ${formatDate(date)}`}
            onClick={() => remove(date)}
          />
        </li>
      ))}
      {!days.length && <li className="list-row muted">No special dates yet</li>}
      <li>
        <button type="button" className="list-row settings-add" onClick={onAdd}>
          <Icon name="plus" />
          <span className="list-row__main">Add a date</span>
        </button>
      </li>
    </ul>
  );
}
