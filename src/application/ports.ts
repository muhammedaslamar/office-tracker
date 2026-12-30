import type { IsoDate } from "@/domain/calendar-date";
import type { Now, Person } from "@/domain/day";
import type { Change, Outcome } from "./change";

/** What the use cases need from the outside. The infrastructure folder provides it. */
export interface Member extends Person {
  id: string;
  name: string;
  username: string;
  timeZone: string;
  isActive: boolean;
}

/** The saved change with its number for Undo, or a problem to show. */
export type Saved = { changeId: string; change: Change; problem?: undefined } | { problem: string };

export interface Members {
  find(id: string): Promise<Member | null>;
  /** Everyone, admins too, with the entries of at least the whole months around these dates. */
  list(from: IsoDate, to: IsoDate): Promise<Member[]>;
  /** Reads the member, lets a use case decide and saves the change, all in one step. */
  change(id: string, decide: (member: Member, now: Now) => Outcome): Promise<Saved>;
  /** Takes back the last change of the member, for a short time. */
  undo(id: string, changeId: string): Promise<{ problem?: string }>;
}

export interface Clock {
  now(): Date;
}

/** One sheet of an Excel file. Text is always written as text, never as a formula. */
export interface SheetTable {
  title: string;
  columns: { label: string; width: number }[];
  rows: (string | number | null)[][];
}
export type MakeWorkbook = (table: SheetTable) => Promise<Buffer>;

export type Role = "user" | "admin";

/** The person who is logged in on this phone or computer. */
export interface CurrentUser {
  id: string;
  name: string;
  username: string;
  role: Role;
  mustChangePassword: boolean;
  isSetUp: boolean;
  timeZone: string;
  /** The login was not made longer for a day or more. */
  isRenewalDue: boolean;
}

export interface NewAccount {
  name: string;
  username: string;
  role: Role;
  isSetUp: boolean;
  timeZone: string;
  joined: IsoDate;
  passwordHash: string;
  recoveryHash: string;
}

/** Accounts in the database. It only ever sees hashes. */
export interface AccountStore {
  /** False when the username is taken. */
  create(account: NewAccount): Promise<boolean>;
  find(id: string): Promise<{ id: string; username: string; role: Role } | null>;
  passwordHash(id: string): Promise<string | null>;
  /** A new password logs out every phone. */
  setPassword(id: string, hash: string): Promise<void>;
  /** A password from the admin must be changed at the next login. It also ends the recovery code. */
  setTemporaryPassword(id: string, hash: string): Promise<void>;
  setRecoveryHash(id: string, hash: string): Promise<void>;
  /** Uses up the old code in the same step, so that it works only once. */
  recover(values: {
    username: string;
    oldRecoveryHash: string;
    recoveryHash: string;
    passwordHash: string;
  }): Promise<boolean>;
  /** False when the username is taken. */
  rename(id: string, name: string, username: string): Promise<boolean>;
  finishSetup(id: string): Promise<void>;
  /** A disabled account is logged out everywhere. */
  setActive(id: string, isActive: boolean, at: Date): Promise<void>;
  remove(id: string): Promise<void>;
  list(): Promise<AccountRow[]>;
  hasAdmin(): Promise<boolean>;
  inviteCode(): Promise<string | null>;
  setInviteCode(code: string): Promise<void>;
  log(adminId: string, action: string, username?: string): Promise<void>;
  /** Saves everything in `work` together, or nothing. */
  together<T>(work: (store: AccountStore) => Promise<T>): Promise<T>;
}

/** An account as the admin sees it. */
export interface AccountRow {
  id: string;
  name: string;
  username: string;
  role: Role;
  isActive: boolean;
  joined: IsoDate;
  timeZone: string;
  /** The moment of the newest punch, or null. */
  lastPunch: Date | null;
  /** Days with punch times or leave. */
  records: number;
}

/** Logins on phones and computers, kept with a cookie. */
export interface Sessions {
  current(): Promise<CurrentUser | null>;
  logIn(username: string, password: string): Promise<"ok" | "wrong" | "disabled">;
  logOut(): Promise<void>;
  /** Makes a login that is in use last longer. */
  renew(): Promise<void>;
}

export interface Secrets {
  hashPassword(password: string): Promise<string>;
  verifyPassword(password: string, hash: string): Promise<boolean>;
  hashCode(code: string): string;
  /** Random letters and numbers that are easy to read, in groups of four. */
  makeCode(groups: number): string;
}

export interface Attempts {
  /** Counts one try. False when there were too many. */
  take(key: string, limit: number, minutes: number): Promise<boolean>;
  clear(key: string): Promise<void>;
}
