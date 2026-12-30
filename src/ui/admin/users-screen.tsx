"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { setUserActive } from "@/app/actions/admin";
import type { AccountRow } from "@/application/ports";
import { formatDate, formatDateWithYear, formatTime, plural } from "@/domain/format";
import { toLocal } from "@/domain/local-time";
import { Button, IconButton } from "../parts/button";
import { type Option, Search, Segmented } from "../parts/choices";
import { copyText } from "../parts/copy-button";
import { MenuButton, type MenuItem } from "../parts/menu";
import { Empty } from "../parts/notice";
import { type Column, type Sort, TableHead } from "../parts/table-head";
import { useMessages } from "../parts/toast";
import { DeleteDialog, InviteDialog, ResetDialog, useAdminAction } from "./account-dialogs";
import { AccountStatus, PersonLabel, PhoneSort, useCountMessage, useFocusOn } from "./parts";
import { changeSort, type Columns, sortRows } from "./sorting";

type Group = "all" | "active" | "disabled";
type Dialog = { kind: "reset" | "delete"; person: AccountRow } | { kind: "invite" } | null;

const SORTS: readonly Option[] = [
  ["name:ascending", "Name"],
  ["last:descending", "Last punch"],
  ["joined:descending", "Newest account"],
];
const COLUMNS: Column[] = [
  { key: "name", label: "Name", canSort: true },
  { key: "username", label: "Username", canSort: true },
  { key: "joined", label: "Joined", canSort: true },
  { key: "last", label: "Last punch", canSort: true },
  { key: "account", label: "Account", canSort: true },
  { key: "menu", label: <span className="sr-only">More</span> },
];
const VALUES: Columns<AccountRow> = {
  name: (person) => person.name,
  username: (person) => person.username,
  joined: (person) => person.joined,
  last: (person) => person.lastPunch?.getTime(),
  account: (person) => (person.isActive ? "Active" : "Disabled"),
};

function lastPunchText({ lastPunch, timeZone }: AccountRow, serverTime: number): string {
  if (!lastPunch) return "Never";
  const { date, minutes } = toLocal(lastPunch, timeZone);
  const today = toLocal(new Date(serverTime), timeZone).date;
  const isOtherYear = date.slice(0, 4) !== today.slice(0, 4);
  return `${date === today ? "Today" : formatDate(date, isOtherYear)}, ${formatTime(minutes)}`;
}

/** The accounts: reset a password, disable, enable or delete a person, and change the invite code. */
export function UsersScreen({
  people,
  inviteCode,
  serverTime,
}: {
  people: AccountRow[];
  inviteCode: string;
  serverTime: number;
}) {
  const { toast } = useMessages();
  const { run } = useAdminAction();
  const focusOn = useFocusOn();
  const [group, setGroup] = useState<Group>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>({ key: "name", direction: "ascending" });
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  const active = people.filter((person) => person.isActive).length;
  const groups: readonly Option<Group>[] = [
    ["all", "All", people.length],
    ["active", "Active", active],
    ["disabled", "Disabled", people.length - active],
  ];
  const shown = people.filter(
    ({ isActive, name, username }) =>
      (group === "all" || isActive === (group === "active")) &&
      `${name} ${username}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  useCountMessage(plural(shown.length, "person", "people"));

  /* With a filter, the row of a person can go away together with the button that was used. */
  const mayLoseFocus = useRef(false);
  useEffect(() => {
    if (mayLoseFocus.current && document.activeElement === document.body) focusOn("users-search");
    mayLoseFocus.current = false;
  }, [people, focusOn]);

  function setActive(person: AccountRow, isActive: boolean) {
    mayLoseFocus.current = true;
    run(
      () => setUserActive(person.id, isActive),
      () =>
        toast(
          isActive
            ? `${person.name} can log in again`
            : `${person.name} is disabled and cannot log in`,
          { label: "Undo", run: () => setActive(person, !isActive) },
        ),
    );
  }

  return (
    <div className="admin-page">
      <header className="page-head">
        <h1>Users</h1>
        <InviteLine code={inviteCode} onChange={() => setDialog({ kind: "invite" })} />
      </header>
      <section className="card table-card" aria-label="Accounts">
        <div className="toolbar toolbar--users">
          <Segmented label="Account" options={groups} value={group} onChange={setGroup} />
          <Search id="users-search" label="Find a person" value={query} onChange={setQuery} />
          <PhoneSort id="users-order" options={SORTS} sort={sort} onChange={setSort} />
        </div>
        {shown.length ? (
          <table className="admin-table admin-table--users table">
            <caption className="sr-only">User accounts</caption>
            <TableHead
              columns={COLUMNS}
              sort={sort}
              onSort={(key) => setSort(changeSort(sort, key, ["name", "username", "account"]))}
            />
            <tbody>
              {sortRows(shown, sort, VALUES).map((person) => (
                <Row
                  key={person.id}
                  person={person}
                  lastPunch={lastPunchText(person, serverTime)}
                  onActive={(isActive) => setActive(person, isActive)}
                  onDialog={(kind) => setDialog({ kind, person })}
                />
              ))}
            </tbody>
          </table>
        ) : (
          <Empty icon="users" title="Nobody matches" text="Try another name or account state.">
            <Button
              onClick={() => {
                setGroup("all");
                setQuery("");
                focusOn("users-search");
              }}
            >
              Clear filters
            </Button>
          </Empty>
        )}
      </section>
      {dialog?.kind === "reset" && <ResetDialog person={dialog.person} onClose={close} />}
      {dialog?.kind === "delete" && (
        <DeleteDialog
          person={dialog.person}
          onClose={close}
          onDeleted={() => {
            close();
            focusOn("users-search");
          }}
        />
      )}
      {dialog?.kind === "invite" && <InviteDialog code={inviteCode} onClose={close} />}
    </div>
  );
}

function InviteLine({ code, onChange }: { code: string; onChange: () => void }) {
  const { toast } = useMessages();
  const text = useRef<HTMLElement>(null);
  return (
    <div className="invite">
      <p>
        Invite code<span className="wide-text"> for new people</span>:{" "}
        <code ref={text}>{code || "None yet"}</code>
      </p>
      {code && (
        <IconButton
          icon="copy"
          label="Copy invite code"
          onClick={async () =>
            toast((await copyText(text.current)) ? "Invite code copied" : "Copy the selected code")
          }
        />
      )}
      <Button kind="text" onClick={onChange}>
        {code ? "Change code" : "Make a code"}
      </Button>
    </div>
  );
}

function Row({
  person,
  lastPunch,
  onActive,
  onDialog,
}: {
  person: AccountRow;
  lastPunch: string;
  onActive: (isActive: boolean) => void;
  onDialog: (kind: "reset" | "delete") => void;
}) {
  const router = useRouter();
  const href = `/admin/users/${person.id}`;
  /* The server refuses these for an admin too. */
  const accountItems: MenuItem[] = [
    { label: "Reset password", icon: "key-round", run: () => onDialog("reset") },
    person.isActive
      ? { label: "Disable", icon: "user-x", run: () => onActive(false) }
      : { label: "Enable", icon: "user-check", run: () => onActive(true) },
    { label: "Delete", icon: "trash-2", isDanger: true, run: () => onDialog("delete") },
  ];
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
          {person.role === "admin" && <span className="muted small">Admin</span>}
        </Link>
      </td>
      <td>{person.username}</td>
      <td>{formatDateWithYear(person.joined)}</td>
      <td>{lastPunch}</td>
      <td className="cell-status">
        <AccountStatus isActive={person.isActive} />
      </td>
      <td className="cell-menu">
        <MenuButton
          label={`More for ${person.name}`}
          items={[
            { label: "Open", icon: "file-text", run: () => router.push(href) },
            ...(person.role === "admin" ? [] : accountItems),
          ]}
        />
      </td>
      <td className="cell-detail">Last punch: {lastPunch}</td>
    </tr>
  );
}
