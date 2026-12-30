"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { type PersonNow } from "@/application/admin-people";
import type { Member } from "@/application/ports";
import { type IsoDate, monthOf } from "@/domain/calendar-date";
import { type Day, firstDateOf } from "@/domain/day";
import { describeWeek, formatDate, formatDateWithYear, formatTime, plural } from "@/domain/format";
import { type SpecialDay, weekAt } from "@/domain/schedule";
import { type Report, reportFor, summarizeMonth } from "@/domain/summary";
import { workDateAt } from "@/domain/work-date";
import { Checkbox, type Option } from "../parts/choices";
import { classNames } from "../parts/class-names";
import { DownloadButton } from "../parts/download-button";
import { Icon } from "../parts/icon";
import { CutReason, Empty } from "../parts/notice";
import { Avatar, Meter } from "../parts/status";
import { type Column, type Sort, TableHead } from "../parts/table-head";
import { MiniMonth } from "./mini-month";
import {
  AccountStatus,
  CountOrNone,
  EditedMark,
  firstNameOf,
  PhoneSort,
  punchText,
  StatusAndEdit,
  TimeOrNone,
  useCountMessage,
} from "./parts";
import { type Period, hasManyYears, periodQuery, readPeriod } from "./period";
import { usePeriodPicker } from "./period-picker";
import { changeSort, type Columns, sortRows } from "./sorting";

const BackToUsers = () => (
  <Link className="back" href="/admin/users">
    <Icon name="arrow-left" small />
    Users
  </Link>
);

/** The full record of one person. View only. */
export function UserScreen({ member, serverTime }: { member: Member; serverTime: number }) {
  const now = workDateAt(member, new Date(serverTime));
  const first = firstDateOf(member);
  /* The address holds the period, because Next.js can show this page again for another link. */
  const params = Object.fromEntries(useSearchParams());
  const period = readPeriod(params, now.today, first);
  const report = reportFor(member, period.from, period.to, now);
  const days = report.days.filter((day) => day.date <= now.today && day.status !== "none");
  useCountMessage(plural(days.length, "day"));

  const { select, fields, isWrong } = usePeriodPicker({
    id: "user",
    period,
    first,
    today: now.today,
    /* The data is here already, so only the address changes. */
    onChange: (next) => history.replaceState(null, "", periodQuery(next)),
  });
  const { from, to } = period;

  return (
    <div className="admin-page" data-wrong-dates={isWrong || undefined}>
      <BackToUsers />
      <header className="page-head user-head">
        <div className="user-title">
          <Avatar name={member.name} large />
          <div>
            <h1>{member.name}</h1>
            <p>
              <span>{member.username}</span>
              <AccountStatus isActive={member.isActive} />
              <span className="muted">Joined {formatDateWithYear(member.joined)}</span>
            </p>
          </div>
        </div>
        <div className="user-actions">
          {select}
          <DownloadButton
            address="/admin/excel"
            body={{ report: "person", id: member.id, from, to }}
            disabled={isWrong || !days.length}
          />
          {fields}
        </div>
      </header>
      <Facts one={{ person: member, now }} period={period} report={report} />
      <div className="user-columns" data-live="columns">
        <DayByDay key={`${from} ${to}`} days={days} withYear={hasManyYears(period)} />
        <div className="user-side">
          {report.cuts.map((cut) => (
            <CutReason key={cut.date} cut={cut} who={firstNameOf(member.name)} />
          ))}
          <MiniMonth one={{ person: member, now }} month={period.month ?? monthOf(to)} />
          <WeeklyShift member={member} from={from} to={to < now.today ? to : now.today} end={to} />
        </div>
      </div>
    </div>
  );
}

function Facts({ one, period, report }: { one: PersonNow; period: Period; report: Report }) {
  const { month } = period;
  const summary = month ? summarizeMonth(one.person, month, one.now) : null;
  const { cuts } = report;
  return (
    <dl className={classNames("facts", summary && "facts--month")} data-live="facts">
      {summary && (
        <div>
          <dt>Late minutes left</dt>
          <dd>
            <span className={summary.isLow ? "late-text" : undefined}>{summary.left} min</span>
            <Meter summary={summary} small />
          </dd>
        </div>
      )}
      <div>
        <dt>Late minutes used</dt>
        <dd>
          {report.used} min {summary && <small>of {summary.limit}</small>}
        </dd>
      </div>
      <div>
        <dt>Late days</dt>
        <dd>{report.lateDays}</dd>
      </div>
      <div>
        <dt>Leave days</dt>
        <dd>{report.leaveDays}</dd>
      </div>
      <div>
        <dt>Half-day cuts</dt>
        <dd>
          {cuts.length}{" "}
          {cuts.length > 0 && <small>{cuts.map((cut) => formatDate(cut.date)).join(", ")}</small>}
        </dd>
      </div>
    </dl>
  );
}

const SORTS: readonly Option[] = [
  ["date:descending", "Newest first"],
  ["date:ascending", "Oldest first"],
  ["late:descending", "Most late"],
];
const COLUMNS: Column[] = [
  { key: "date", label: "Date", canSort: true },
  { key: "in", label: "Punch in", isNumber: true },
  { key: "out", label: "Punch out", isNumber: true },
  { key: "late", label: "Late", isNumber: true, canSort: true },
  { key: "status", label: "Status" },
];
const VALUES: Columns<Day> = { date: (day) => day.date, late: (day) => day.late || null };

function DayByDay({ days, withYear }: { days: Day[]; withYear: boolean }) {
  const [isLateOnly, setLateOnly] = useState(false);
  const [sort, setSort] = useState<Sort>({ key: "date", direction: "descending" });
  const shown = days.filter((day) => !isLateOnly || day.late > 0).reverse();
  return (
    <section className="card table-card" aria-labelledby="user-report">
      <div className="toolbar toolbar--report">
        <h2 id="user-report">Day by day</h2>
        <Checkbox id="user-late" isChecked={isLateOnly} onChange={setLateOnly}>
          Late days only
        </Checkbox>
        <PhoneSort id="user-order" options={SORTS} sort={sort} onChange={setSort} />
      </div>
      {shown.length ? (
        <table className="admin-table admin-table--report table">
          <caption className="sr-only">Day by day</caption>
          <TableHead
            columns={COLUMNS}
            sort={sort}
            onSort={(key) => setSort(changeSort(sort, key, []))}
          />
          <tbody>
            {sortRows(shown, sort, VALUES).map((day) => (
              <DayRow key={day.date} day={day} withYear={withYear} />
            ))}
          </tbody>
        </table>
      ) : (
        <Empty
          icon="calendar"
          title="No days to show"
          text={
            isLateOnly
              ? "There are no late days in this period."
              : "There are no records in this period."
          }
        />
      )}
    </section>
  );
}

function DayRow({ day, withYear }: { day: Day; withYear: boolean }) {
  const isQuiet = ["off", "holiday"].includes(day.status);
  return (
    <tr className={isQuiet ? "is-quiet" : undefined}>
      <td className="cell-name">{formatDate(day.date, withYear)}</td>
      <td className="is-number">
        <TimeOrNone time={day.in} />
      </td>
      <td className="is-number">
        <TimeOrNone time={day.out} />
      </td>
      <td className="is-number cell-value">
        <CountOrNone count={day.late} unit=" min" />
      </td>
      <td className="cell-status">
        <StatusAndEdit day={day} />
      </td>
      <td className="cell-detail">
        {day.in != null && punchText(day)}
        <EditedMark day={day} />
      </td>
    </tr>
  );
}

function describeSpecialDay(day: SpecialDay): string {
  if (day.kind === "holiday") return day.name;
  if (day.kind === "week-off") return "Week off";
  return `${formatTime(day.start)} to ${formatTime(day.end)}`;
}

/** The weekly shift that counts at the end of the period, and the special dates inside it. */
function WeeklyShift({
  member,
  from,
  to,
  end,
}: {
  member: Member;
  from: IsoDate;
  to: IsoDate;
  end: IsoDate;
}) {
  const special = Object.entries(member.schedule.specialDays)
    .filter(([date]) => date >= from && date <= end)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, day]) => ({ days: formatDate(date), text: describeSpecialDay(day) }));
  return (
    <section className="card side-card">
      <h2>Weekly shift</h2>
      <dl className="shift-list">
        {[...describeWeek(weekAt(member.schedule, to)), ...special].map(({ days, text }) => (
          <div key={days}>
            <dt>{days}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function UserNotFound() {
  return (
    <div className="admin-page">
      <BackToUsers />
      <header className="page-head">
        <h1>User record</h1>
      </header>
      <div className="card">
        <Empty
          icon="user-x"
          title="This person was not found"
          text="The account may have been deleted, or the link is wrong."
        >
          <Link className="button button--secondary" href="/admin/users">
            See all users
          </Link>
        </Empty>
      </div>
    </div>
  );
}
