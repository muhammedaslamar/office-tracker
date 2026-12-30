"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { findOtherMonth } from "@/app/actions/admin";
import {
  type AttendanceRecord,
  findRecords,
  firstDateOfAll,
  NO_FILTERS,
  peopleAt,
  RECORD_STATUSES,
  type RecordFilters,
} from "@/application/admin-people";
import type { Member } from "@/application/ports";
import type { IsoDate, IsoMonth } from "@/domain/calendar-date";
import { formatDate, formatMonth, plural } from "@/domain/format";
import { Button, IconButton } from "../parts/button";
import { Checkbox, type Option, Search, Select } from "../parts/choices";
import { classNames } from "../parts/class-names";
import { DownloadButton } from "../parts/download-button";
import { Empty } from "../parts/notice";
import { type Column, type Sort, TableHead } from "../parts/table-head";
import {
  AdminHead,
  CountOrNone,
  EditedMark,
  PersonLabel,
  PhoneSort,
  punchText,
  StatusAndEdit,
  TimeOrNone,
  useCountMessage,
  useFocusOn,
} from "./parts";
import { hasManyYears, monthPeriod, type Period, periodName, periodQuery } from "./period";
import { usePeriodPicker } from "./period-picker";
import { changeSort, type Columns, sortRows } from "./sorting";

const PAGE_SIZE = 25;
const SORTS: readonly Option[] = [
  ["date:descending", "Newest first"],
  ["date:ascending", "Oldest first"],
  ["late:descending", "Most late"],
  ["name:ascending", "Name"],
];
const COLUMNS: Column[] = [
  { key: "date", label: "Date", canSort: true },
  { key: "name", label: "Name", canSort: true },
  { key: "in", label: "Punch in", isNumber: true },
  { key: "out", label: "Punch out", isNumber: true },
  { key: "late", label: "Late", isNumber: true, canSort: true },
  { key: "status", label: "Status" },
];
const VALUES: Columns<AttendanceRecord> = {
  date: ({ day }) => day.date,
  name: ({ person }) => person.name,
  late: ({ day }) => day.late || null,
};

/** Every attendance record of a period. View only. */
export function AttendanceScreen({
  members,
  serverTime,
  today,
  period: saved,
}: {
  members: Member[];
  serverTime: number;
  today: IsoDate;
  period: Period;
}) {
  const router = useRouter();
  const [isLoading, startTransition] = useTransition();
  const [period, showPeriod] = useOptimistic(saved);
  const [filters, setFilters] = useState<RecordFilters>(NO_FILTERS);
  const [areFiltersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<Sort>({ key: "date", direction: "descending" });
  const [page, setPage] = useState(1);
  const card = useRef<HTMLElement>(null);
  const focusOn = useFocusOn();

  const records = findRecords(peopleAt(members, new Date(serverTime)), saved, filters);
  const pages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const shown = sortRows(records, sort, VALUES).slice(start, start + PAGE_SIZE);
  const count = plural(records.length, "record");
  useCountMessage(count);

  const { person, status, query, isLateOnly } = filters;
  const filterCount = [person !== "all", status !== "all", isLateOnly].filter(Boolean).length;
  const isFiltered = filterCount > 0 || query.trim() !== "";

  /** Any change of what is shown goes back to the first page. */
  function change(values: Partial<RecordFilters>) {
    setFilters({ ...filters, ...values });
    setPage(1);
  }
  function changePeriod(next: Period) {
    setPage(1);
    startTransition(() => {
      showPeriod(next);
      router.replace(`/admin/attendance${periodQuery(next)}`, { scroll: false });
    });
  }
  function clear() {
    change(NO_FILTERS);
    focusOn("attendance-search");
  }
  const { select, fields, isWrong } = usePeriodPicker({
    id: "attendance",
    period,
    first: firstDateOfAll(members, today),
    today,
    onChange: changePeriod,
  });
  const names = members.map((member) => [member.id, member.name] as const);

  return (
    <div className="admin-page" data-wrong-dates={isWrong || undefined}>
      <AdminHead
        title="Attendance"
        text={isWrong ? "" : `${count}, ${periodName(saved)}`}
        extra={
          isFiltered &&
          records.length > 0 && (
            <Button kind="text" onClick={clear}>
              Clear filters
            </Button>
          )
        }
      >
        <DownloadButton
          address="/admin/excel"
          body={{ report: "attendance", from: saved.from, to: saved.to, ...filters }}
          disabled={isWrong || isLoading || !records.length}
        />
      </AdminHead>
      <section ref={card} className="card table-card" aria-label="Records">
        <div className="toolbar toolbar--attendance">
          <Search
            id="attendance-search"
            label="Name or date"
            value={query}
            onChange={(next) => change({ query: next })}
          />
          {select}
          <Button
            className="filters-button"
            aria-expanded={areFiltersOpen}
            aria-controls="attendance-filters"
            onClick={() => setFiltersOpen(!areFiltersOpen)}
          >
            Filters{filterCount > 0 && ` (${filterCount})`}
          </Button>
          <div
            id="attendance-filters"
            className={classNames("filters", areFiltersOpen && "is-open")}
          >
            <Select
              id="attendance-person"
              label="Person"
              hideLabel
              options={[["all", "All people"], ...names]}
              value={person}
              onChange={(next) => change({ person: next })}
            />
            <Select
              id="attendance-status"
              label="Status"
              hideLabel
              options={RECORD_STATUSES}
              value={status}
              onChange={(next) => change({ status: next })}
            />
            <PhoneSort id="attendance-order" options={SORTS} sort={sort} onChange={setSort} />
            <Checkbox
              id="attendance-late"
              isChecked={isLateOnly}
              onChange={(next) => change({ isLateOnly: next })}
            >
              Late days only
            </Checkbox>
          </div>
          {fields}
        </div>
        <div data-live="results" aria-busy={isLoading || undefined}>
          {shown.length ? (
            <>
              <table className="admin-table admin-table--attendance table">
                <caption className="sr-only">Attendance records</caption>
                <TableHead
                  columns={COLUMNS}
                  sort={sort}
                  onSort={(key) => setSort(changeSort(sort, key, ["name"]))}
                />
                <tbody>
                  {shown.map((record) => (
                    <Row
                      key={`${record.person.id} ${record.day.date}`}
                      record={record}
                      period={saved}
                    />
                  ))}
                </tbody>
              </table>
              <Pager
                text={`${start + 1} to ${start + shown.length} of ${records.length}`}
                page={current}
                pages={pages}
                onTurn={(next, isPointer) => {
                  setPage(next);
                  if (isPointer) card.current?.scrollIntoView();
                }}
              />
            </>
          ) : (
            !isLoading && (
              <NoRecords
                period={saved}
                filters={filters}
                onMonth={(month) => changePeriod(monthPeriod(month))}
                onClear={isFiltered ? clear : undefined}
              />
            )
          )}
        </div>
      </section>
    </div>
  );
}

function Row({ record: { person, day }, period }: { record: AttendanceRecord; period: Period }) {
  const router = useRouter();
  const href = `/admin/users/${person.id}${periodQuery(period)}`;
  return (
    <tr className="is-link" onClick={() => router.push(href)}>
      <td>{formatDate(day.date, hasManyYears(period))}</td>
      <td className="cell-name">
        <Link
          className="person"
          href={href}
          prefetch={false}
          onClick={(event) => event.stopPropagation()}
        >
          <PersonLabel name={person.name} />
        </Link>
      </td>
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
        {formatDate(day.date, hasManyYears(period))}
        {day.in != null && `, ${punchText(day).replace("In ", "in ")}`}
        <EditedMark day={day} />
      </td>
    </tr>
  );
}

function Pager({
  text,
  page,
  pages,
  onTurn,
}: {
  text: string;
  page: number;
  pages: number;
  onTurn: (page: number, isPointer: boolean) => void;
}) {
  const nav = useRef<HTMLElement>(null);
  /* At the first or last page the arrow just used is off, so the focus goes to the other one. */
  useEffect(() => {
    if (document.activeElement === document.body && page !== 1)
      nav.current
        ?.querySelector<HTMLElement>("button:not(:disabled)")
        ?.focus({ preventScroll: true });
  }, [page]);
  return (
    <nav ref={nav} className="pager" aria-label="Pages">
      <p>{text}</p>
      <div>
        <IconButton
          icon="chevron-left"
          label="Previous page"
          disabled={page <= 1}
          onClick={(event) => onTurn(page - 1, event.detail > 0)}
        />
        <span>
          Page {page} of {pages}
        </span>
        <IconButton
          icon="chevron-right"
          label="Next page"
          disabled={page >= pages}
          onClick={(event) => onTurn(page + 1, event.detail > 0)}
        />
      </div>
    </nav>
  );
}

/** Nothing found: another month may have it. */
function NoRecords({
  period,
  filters,
  onMonth,
  onClear,
}: {
  period: Period;
  filters: RecordFilters;
  onMonth: (month: IsoMonth) => void;
  onClear?: () => void;
}) {
  const [other, setOther] = useState<{ month: IsoMonth; count: number } | null>(null);
  const { month } = period;
  useEffect(() => {
    let isOld = false;
    const timer = setTimeout(async () => {
      const found = await findOtherMonth(filters, month).catch(() => null);
      if (!isOld) setOther(found);
    }, 400);
    return () => {
      isOld = true;
      clearTimeout(timer);
    };
  }, [filters, month]);

  return (
    <Empty
      icon="list"
      title={`No records ${month ? "in" : "from"} ${periodName(period)}`}
      text={
        other
          ? `${formatMonth(other.month)} has ${plural(other.count, "record")}.`
          : "Choose another month or remove a filter."
      }
    >
      <div className="empty-actions">
        {other && (
          <Button onClick={() => onMonth(other.month)}>Show {formatMonth(other.month)}</Button>
        )}
        {onClear && <Button onClick={onClear}>Clear filters</Button>}
      </div>
    </Empty>
  );
}
