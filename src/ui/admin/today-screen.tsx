"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { peopleAt } from "@/application/admin-people";
import type { Member } from "@/application/ports";
import { monthOf } from "@/domain/calendar-date";
import type { Now } from "@/domain/day";
import { dayWord } from "@/domain/day-label";
import { formatDateWithYear, formatTime, monthWord, plural, WEEKDAY_NAMES } from "@/domain/format";
import { weekdayOf } from "@/domain/calendar-date";
import { Button } from "../parts/button";
import { type Option, Search, Segmented, Select } from "../parts/choices";
import { useDownload } from "../parts/download-button";
import { Icon } from "../parts/icon";
import { MenuButton } from "../parts/menu";
import { Empty } from "../parts/notice";
import { type Column, type Sort, TableHead } from "../parts/table-head";
import {
  AdminHead,
  CountOrNone,
  DayWord,
  LeftCell,
  PersonLabel,
  PhoneSort,
  ShiftText,
  TimeOrNone,
  useCountMessage,
  useFocusOn,
} from "./parts";
import { monthPeriod } from "./period";
import { useLeave } from "../parts/use-leave";
import { PersonPanel } from "./person-panel";
import { changeSort, type Columns, sortRows } from "./sorting";
import { isShown, TODAY_GROUPS, type TodayGroup, type TodayRow, todayRows } from "./today-rows";

const SORTS: readonly Option[] = [
  ["late:descending", "Most late today"],
  ["name:ascending", "Name"],
  ["in:ascending", "First punch in"],
  ["left:ascending", "Least left"],
];
const VALUES: Columns<TodayRow> = {
  name: (row) => row.person.name,
  shift: (row) => row.day.shift?.start,
  in: (row) => row.day.in,
  out: (row) => row.day.out,
  late: (row) => row.day.late || null,
  status: (row) => dayWord(row.day),
  left: (row) => row.summary.left,
};
const ASCENDING_FIRST = ["name", "shift", "in", "out", "status", "left"];

export function TodayScreen({
  members,
  serverTime,
  now,
}: {
  members: Member[];
  serverTime: number;
  /** The date and time of the admin. */
  now: Now;
}) {
  const [group, setGroup] = useState<TodayGroup>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "late", direction: "descending" });
  const [openId, setOpenId] = useState<string | null>(null);
  useLeave(() => setOpenId(null));
  const focusOn = useFocusOn();

  const all = todayRows(peopleAt(members, new Date(serverTime)));
  const shown = all.filter((row) => isShown(row, group, query));
  const open = all.find((row) => row.person.id === openId);
  useCountMessage(plural(shown.length, "person", "people"));

  const countOf = (key: TodayGroup) =>
    key === "all" ? all.length : all.filter((row) => row.group === key).length;
  const groups = TODAY_GROUPS.filter(([key]) => key !== "off" || countOf(key)).map(
    ([key, label]) => [key, label, countOf(key)] as const,
  );

  const columns: Column[] = [
    { key: "name", label: "Name", canSort: true },
    { key: "shift", label: "Shift", canSort: true },
    { key: "in", label: "Punch in", isNumber: true, canSort: true },
    { key: "out", label: "Punch out", isNumber: true, canSort: true },
    { key: "late", label: "Late today", isNumber: true, canSort: true },
    { key: "status", label: "Status", canSort: true },
    {
      key: "left",
      label: (
        <span>
          Late minutes left<span className="sr-only"> in {monthWord(monthOf(now.today))}</span>
        </span>
      ),
      isNumber: true,
      canSort: true,
    },
    { key: "menu", label: <span className="sr-only">More</span> },
  ];

  return (
    <div className="admin-page">
      <AdminHead
        title="Today"
        text={`${WEEKDAY_NAMES[weekdayOf(now.today)]} ${formatDateWithYear(now.today)}`}
      >
        <p className="small">Updated {formatTime(now.minutes)}</p>
      </AdminHead>
      <Presence rows={all} onOpen={setOpenId} />
      <section className="card table-card" aria-label="People today">
        <div className="toolbar toolbar--today">
          <div className="wide-only">
            <Segmented label="Status" options={groups} value={group} onChange={setGroup} />
          </div>
          <div className="narrow-only">
            <Select
              id="today-status"
              label="Status"
              hideLabel
              options={groups.map(([key, label, count]) => [key, `${label} (${count})`] as const)}
              value={group}
              onChange={setGroup}
            />
          </div>
          <PhoneSort id="today-order" options={SORTS} sort={sort} onChange={setSort} />
          <Search id="today-search" label="Find a person" value={query} onChange={setQuery} />
        </div>
        {shown.length ? (
          <table className="admin-table admin-table--today table">
            <caption className="sr-only">Everyone&apos;s punches today</caption>
            <TableHead
              columns={columns}
              sort={sort}
              onSort={(key) => setSort(changeSort(sort, key, ASCENDING_FIRST))}
            />
            <tbody>
              {sortRows(shown, sort, VALUES).map((row) => (
                <Row key={row.person.id} row={row} onOpen={() => setOpenId(row.person.id)} />
              ))}
            </tbody>
          </table>
        ) : (
          <Empty icon="search" title="Nobody matches" text="Try another name or status.">
            <Button
              onClick={() => {
                setGroup("all");
                setQuery("");
                focusOn("today-search");
              }}
            >
              Clear filters
            </Button>
          </Empty>
        )}
      </section>
      {open && <PersonPanel row={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function Presence({ rows, onOpen }: { rows: TodayRow[]; onOpen: (id: string) => void }) {
  const isIn = rows.filter((row) => row.day.in != null).length;
  const missing = rows.filter((row) => row.group === "not-in");
  return (
    <div className="presence">
      <p>
        <b>
          {isIn} of {rows.length}
        </b>{" "}
        punched in
      </p>
      {missing.length > 0 && (
        <ul>
          {missing.map(({ person, day }) => (
            <li key={person.id}>
              <button type="button" className="presence__person" onClick={() => onOpen(person.id)}>
                <span className="status status--not-in">{person.name}</span>
                <span>not in yet, shift began {formatTime(day.shift!.start)}</span>
                <Icon name="chevron-right" small />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PhoneLine({ day }: { day: TodayRow["day"] }) {
  if (day.status === "not-in") return `Shift began ${formatTime(day.shift!.start)}`;
  if (day.status === "not-started") return `Starts ${formatTime(day.shift!.start)}`;
  if (day.in == null) return <ShiftText shift={day.shift} />;
  return `In ${formatTime(day.in)}${day.late ? `, ${day.late} min late` : ""}`;
}

function Row({ row, onOpen }: { row: TodayRow; onOpen: () => void }) {
  const { person, day, summary } = row;
  const router = useRouter();
  const { download } = useDownload();
  return (
    <tr className="is-link" onClick={onOpen}>
      <td className="cell-name">
        <button type="button" className="person">
          <PersonLabel name={person.name} />
        </button>
      </td>
      <td>
        <ShiftText shift={day.shift} />
      </td>
      <td className="is-number">
        <TimeOrNone time={day.in} />
      </td>
      <td className="is-number">
        <TimeOrNone time={day.out} />
      </td>
      <td className="is-number">
        <CountOrNone count={day.late} unit=" min" />
      </td>
      <td className="cell-status">
        <DayWord day={day} />
      </td>
      <td className="is-number cell-value">
        <LeftCell summary={summary} />
      </td>
      <td className="cell-menu">
        <MenuButton
          label={`More for ${person.name}`}
          items={[
            {
              label: "Open full record",
              icon: "file-text",
              run: () => router.push(`/admin/users/${person.id}`),
            },
            {
              label: "Download Excel",
              icon: "download",
              run: () => {
                const { from, to } = monthPeriod(summary.month);
                download({
                  address: "/admin/excel",
                  body: { report: "person", id: person.id, from, to },
                });
              },
            },
          ]}
        />
      </td>
      <td className="cell-detail">
        <PhoneLine day={day} />
      </td>
    </tr>
  );
}
