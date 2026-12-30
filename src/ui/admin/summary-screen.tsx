"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import {
  firstDateOfAll,
  peopleAt,
  type PersonSummary,
  summarizePeople,
} from "@/application/admin-people";
import type { Member } from "@/application/ports";
import { type IsoDate, type IsoMonth, monthOf, monthsBetween } from "@/domain/calendar-date";
import { formatDate, formatMonth, plural } from "@/domain/format";
import type { HalfDayCut } from "@/domain/half-day-cuts";
import { Button } from "../parts/button";
import { type Option, Search, Select } from "../parts/choices";
import { DownloadButton } from "../parts/download-button";
import { Empty } from "../parts/notice";
import { type Column, type Sort, TableHead } from "../parts/table-head";
import {
  AdminHead,
  CountOrNone,
  LeftCell,
  None,
  PersonLabel,
  PhoneSort,
  useCountMessage,
  useFocusOn,
} from "./parts";
import { changeSort, type Columns, sortRows } from "./sorting";

const SORTS: readonly Option[] = [
  ["left:ascending", "Least left"],
  ["lateDays:descending", "Most late days"],
  ["cuts:descending", "Most half-day cuts"],
  ["name:ascending", "Name"],
];
const COLUMNS: Column[] = [
  { key: "name", label: "Name", canSort: true },
  { key: "used", label: "Late minutes used", isNumber: true, canSort: true },
  { key: "left", label: "Late minutes left", isNumber: true, canSort: true },
  { key: "lateDays", label: "Late days", isNumber: true, canSort: true },
  { key: "leaveDays", label: "Leave days", isNumber: true, canSort: true },
  { key: "missing", label: "Missing punches", isNumber: true, canSort: true },
  { key: "cuts", label: "Half-day cuts", canSort: true },
];
const VALUES = {
  name: ({ person }) => person.name,
  used: ({ summary }) => summary.used,
  left: ({ summary }) => summary.left,
  lateDays: ({ summary }) => summary.lateDays,
  leaveDays: ({ summary }) => summary.leaveDays,
  missing: ({ summary }) => summary.missingDays,
  cuts: ({ summary }) => summary.cuts.length,
} satisfies Columns<PersonSummary>;

/** One line for each person for a month. */
export function SummaryScreen({
  members,
  serverTime,
  today,
  month: saved,
}: {
  members: Member[];
  serverTime: number;
  today: IsoDate;
  month: IsoMonth;
}) {
  const router = useRouter();
  const [isLoading, startTransition] = useTransition();
  const [month, showMonth] = useOptimistic(saved);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "left", direction: "ascending" });
  const focusOn = useFocusOn();
  const rows = summarizePeople(peopleAt(members, new Date(serverTime)), saved, query);
  useCountMessage(plural(rows.length, "person", "people"));

  const months = monthsBetween(monthOf(firstDateOfAll(members, today)), monthOf(today)).reverse();
  const change = (next: IsoMonth) =>
    startTransition(() => {
      showMonth(next);
      router.replace(`/admin/summary?month=${next}`, { scroll: false });
    });

  return (
    <div className="admin-page">
      <AdminHead title="Summary" text={formatMonth(saved)}>
        <DownloadButton
          address="/admin/excel"
          body={{ report: "summary", month: saved, query }}
          disabled={isLoading || !rows.length}
        />
      </AdminHead>
      <section className="card table-card" aria-label="People">
        <div className="toolbar toolbar--summary">
          <Search id="summary-search" label="Find a person" value={query} onChange={setQuery} />
          <Select
            id="summary-month"
            label="Period"
            hideLabel
            options={months.map((key) => [key, formatMonth(key)] as const)}
            value={month}
            onChange={change}
          />
          <PhoneSort id="summary-order" options={SORTS} sort={sort} onChange={setSort} />
          <Totals rows={rows} />
        </div>
        <div aria-busy={isLoading || undefined}>
          {rows.length ? (
            <table className="admin-table admin-table--summary table">
              <caption className="sr-only">Summary for {formatMonth(saved)}</caption>
              <TableHead
                columns={COLUMNS}
                sort={sort}
                onSort={(key) => setSort(changeSort(sort, key, ["name", "left"]))}
              />
              <tbody>
                {sortRows(rows, sort, VALUES).map((row) => (
                  <Row key={row.person.id} row={row} />
                ))}
              </tbody>
            </table>
          ) : (
            <Empty icon="search" title="Nobody matches" text="Try another name.">
              <Button
                onClick={() => {
                  setQuery("");
                  focusOn("summary-search");
                }}
              >
                Clear search
              </Button>
            </Empty>
          )}
        </div>
      </section>
    </div>
  );
}

function Totals({ rows }: { rows: PersonSummary[] }) {
  const sum = (read: (row: PersonSummary) => number) =>
    rows.reduce((total, row) => total + read(row), 0);
  const items: [count: number, one: string, many: string][] = [
    [rows.length, "person", "people"],
    [sum(VALUES.used), "late minute used", "late minutes used"],
    [sum(VALUES.lateDays), "late day", "late days"],
    [sum(VALUES.leaveDays), "leave day", "leave days"],
    [sum(VALUES.missing), "missing punch", "missing punches"],
    [sum(VALUES.cuts), "half-day cut", "half-day cuts"],
  ];
  return (
    <ul className="totals" aria-label="Totals">
      {items.map(([count, one, many]) => (
        <li key={one}>
          <b>{count}</b> {count === 1 ? one : many}
        </li>
      ))}
    </ul>
  );
}

function CutDates({ cuts }: { cuts: HalfDayCut[] }) {
  if (!cuts.length) return <None />;
  return (
    <>
      <span className="status status--cut">{cuts.length}</span>{" "}
      <span className="muted">{cuts.map((cut) => formatDate(cut.date)).join(", ")}</span>
    </>
  );
}

function Row({ row: { person, summary } }: { row: PersonSummary }) {
  const router = useRouter();
  const href = `/admin/users/${person.id}?month=${summary.month}`;
  return (
    <tr className="is-link" onClick={() => router.push(href)}>
      <td className="cell-name">
        <Link
          className="person"
          href={href}
          prefetch={false}
          onClick={(event) => event.stopPropagation()}
        >
          <PersonLabel name={person.name} />
          {!person.isActive && <span className="muted small">Disabled</span>}
        </Link>
      </td>
      <td className="is-number">
        {summary.used} <span className="muted">of {summary.limit}</span>
      </td>
      <td className="is-number cell-status">
        <LeftCell summary={summary} />
      </td>
      <td className="is-number">
        <CountOrNone count={summary.lateDays} />
      </td>
      <td className="is-number">
        <CountOrNone count={summary.leaveDays} />
      </td>
      <td className="is-number">
        <CountOrNone count={summary.missingDays} />
      </td>
      <td>
        <CutDates cuts={summary.cuts} />
      </td>
      <td className="cell-detail">
        {summary.used} min used, {plural(summary.lateDays, "late day")}
        {summary.cuts.length > 0 && (
          <>
            , <span className="problem-text">{plural(summary.cuts.length, "half-day cut")}</span>
          </>
        )}
      </td>
    </tr>
  );
}
