import { and, asc, between, eq, inArray } from "drizzle-orm";
import { type Change, reverseOf } from "@/application/change";
import type { Clock, Member, Members } from "@/application/ports";
import { addDays, firstDayOf, type IsoDate, lastDayOf, monthOf } from "@/domain/calendar-date";
import type { Entry } from "@/domain/day";
import { groupBy } from "@/domain/group-by";
import { minutesOn, toInstant, toLocal } from "@/domain/local-time";
import { workDateAt } from "@/domain/work-date";
import type { Database, Transaction } from "./connect";
import {
  attendance,
  disabledPeriod,
  lastChange,
  limitVersion,
  shiftVersion,
  specialDay,
  user,
} from "./schema";

const UNDO_TIME = 5 * 60_000;

type UserRow = typeof user.$inferSelect;
type AttendanceRow = typeof attendance.$inferSelect;

function toEntry(row: AttendanceRow, timeZone: string): Entry {
  return {
    ...(row.punchIn && { in: minutesOn(row.date, row.punchIn, timeZone) }),
    ...(row.punchOut && { out: minutesOn(row.date, row.punchOut, timeZone) }),
    ...(row.leave && { leave: row.leave }),
    ...(row.edited && { edited: row.edited }),
  };
}

export function createMembers(db: Database, clock: Clock): Members {
  return {
    async find(id) {
      const rows = await db.select().from(user).where(eq(user.id, id));
      return (await loadMembers(db, rows)).at(0) ?? null;
    },

    async list(from, to) {
      const rows = await db.select().from(user).orderBy(asc(user.name));
      /* Cuts need whole months, and a night shift can have started on the day before. */
      const range = { from: addDays(firstDayOf(monthOf(from)), -1), to: lastDayOf(monthOf(to)) };
      return loadMembers(db, rows, range);
    },

    change: (id, decide) =>
      db.transaction(async (tx) => {
        const member = await lockMember(tx, id);
        if (!member) return { problem: "This account was not found." };
        const now = workDateAt(member, clock.now());
        const outcome = decide(member, now);
        if (outcome.problem !== undefined) return { problem: outcome.problem };
        await save(tx, member, outcome.change);
        const undo = {
          changeId: crypto.randomUUID(),
          reverse: reverseOf(member, outcome.change),
          at: clock.now(),
        };
        await tx
          .insert(lastChange)
          .values({ userId: id, ...undo })
          .onConflictDoUpdate({ target: lastChange.userId, set: undo });
        return { changeId: undo.changeId, change: outcome.change };
      }),

    undo: (id, changeId) =>
      db.transaction(async (tx) => {
        const member = await lockMember(tx, id);
        const [last] = await tx
          .delete(lastChange)
          .where(and(eq(lastChange.userId, id), eq(lastChange.changeId, changeId)))
          .returning();
        if (!member || !last || clock.now().getTime() - last.at.getTime() > UNDO_TIME)
          return { problem: "This change can no longer be undone." };
        await save(tx, member, last.reverse);
        return {};
      }),
  };
}

/** The lock makes two changes of one person wait for each other. */
async function lockMember(tx: Transaction, id: string): Promise<Member | undefined> {
  const rows = await tx.select().from(user).where(eq(user.id, id)).for("update");
  return (await loadMembers(tx, rows)).at(0);
}

async function loadMembers(
  db: Database | Transaction,
  rows: UserRow[],
  range?: { from: IsoDate; to: IsoDate },
): Promise<Member[]> {
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);
  const inRange = range && between(attendance.date, range.from, range.to);
  const shifts = await db
    .select()
    .from(shiftVersion)
    .where(inArray(shiftVersion.userId, ids))
    .orderBy(asc(shiftVersion.from));
  const limits = await db
    .select()
    .from(limitVersion)
    .where(inArray(limitVersion.userId, ids))
    .orderBy(asc(limitVersion.from));
  const specialDays = await db.select().from(specialDay).where(inArray(specialDay.userId, ids));
  const disabled = await db
    .select()
    .from(disabledPeriod)
    .where(inArray(disabledPeriod.userId, ids))
    .orderBy(asc(disabledPeriod.from));
  const entries = await db
    .select()
    .from(attendance)
    .where(and(inArray(attendance.userId, ids), inRange));

  const [shiftsOf, limitsOf, specialDaysOf, disabledOf, entriesOf] = [
    byUser(shifts),
    byUser(limits),
    byUser(specialDays),
    byUser(disabled),
    byUser(entries),
  ];
  return rows.map(({ id, name, username, timeZone, isActive, joined }) => ({
    id,
    name,
    username,
    timeZone,
    isActive,
    joined,
    disabled: disabledOf(id).map(({ from, until }) => ({
      from: toLocal(from, timeZone).date,
      until: until && toLocal(until, timeZone).date,
    })),
    schedule: {
      shifts: shiftsOf(id).map(({ from, week }) => ({ from, week })),
      limits: limitsOf(id).map(({ from, minutes }) => ({ from, minutes })),
      specialDays: Object.fromEntries(specialDaysOf(id).map(({ date, day }) => [date, day])),
    },
    entries: Object.fromEntries(entriesOf(id).map((row) => [row.date, toEntry(row, timeZone)])),
  }));
}

function byUser<T extends { userId: string }>(rows: T[]): (id: string) => T[] {
  const groups = groupBy(rows, (row) => row.userId);
  return (id) => groups.get(id) ?? [];
}

async function save(tx: Transaction, member: Member, change: Change): Promise<void> {
  const { id: userId, timeZone } = member;
  switch (change.kind) {
    case "entry": {
      const { date, entry } = change;
      if (!entry) {
        await tx
          .delete(attendance)
          .where(and(eq(attendance.userId, userId), eq(attendance.date, date)));
        return;
      }
      const values = {
        punchIn: entry.in == null ? null : toInstant(date, entry.in, timeZone),
        punchOut: entry.out == null ? null : toInstant(date, entry.out, timeZone),
        leave: entry.leave ?? null,
        edited: entry.edited ?? null,
      };
      await tx
        .insert(attendance)
        .values({ userId, date, ...values })
        .onConflictDoUpdate({ target: [attendance.userId, attendance.date], set: values });
      return;
    }
    case "special-day": {
      const { date, day } = change;
      if (!day) {
        await tx
          .delete(specialDay)
          .where(and(eq(specialDay.userId, userId), eq(specialDay.date, date)));
        return;
      }
      await tx
        .insert(specialDay)
        .values({ userId, date, day })
        .onConflictDoUpdate({ target: [specialDay.userId, specialDay.date], set: { day } });
      return;
    }
    case "shifts":
      await tx.delete(shiftVersion).where(eq(shiftVersion.userId, userId));
      await tx
        .insert(shiftVersion)
        .values(change.versions.map((version) => ({ userId, ...version })));
      return;
    case "limits":
      await tx.delete(limitVersion).where(eq(limitVersion.userId, userId));
      await tx
        .insert(limitVersion)
        .values(change.versions.map((version) => ({ userId, ...version })));
      return;
  }
}
