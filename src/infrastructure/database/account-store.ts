import { and, asc, count, eq, isNull, sql } from "drizzle-orm";
import type { AccountStore } from "@/application/ports";
import { monthOf } from "@/domain/calendar-date";
import { DEFAULT_LIMIT, DEFAULT_WEEK } from "@/domain/schedule";
import type { Database, Transaction } from "./connect";
import {
  account,
  adminLog,
  attendance,
  disabledPeriod,
  inviteCode,
  limitVersion,
  recoveryCode,
  session,
  shiftVersion,
  user,
} from "./schema";

const PASSWORD_LOGIN = "credential";

/** Better Auth needs an email for each account. This one is never shown and cannot receive mail. */
const hiddenEmail = (id: string) => `${id}@office-tracker.invalid`;

/** PostgreSQL refuses a second row with the same username, also when two people save at once. */
const isTaken = (error: unknown): boolean =>
  error instanceof Error && (("code" in error && error.code === "23505") || isTaken(error.cause));

export function createAccountStore(db: Database | Transaction): AccountStore {
  async function setPassword(tx: Transaction, userId: string, hash: string, mustChange: boolean) {
    await tx
      .update(account)
      .set({ password: hash, updatedAt: new Date() })
      .where(and(eq(account.userId, userId), eq(account.providerId, PASSWORD_LOGIN)));
    await tx.update(user).set({ mustChangePassword: mustChange }).where(eq(user.id, userId));
    await tx.delete(session).where(eq(session.userId, userId));
  }

  return {
    create: ({ passwordHash, recoveryHash, joined, ...values }) =>
      db.transaction(async (tx) => {
        const id = crypto.randomUUID();
        const created = await tx
          .insert(user)
          .values({
            id,
            joined,
            email: hiddenEmail(id),
            displayUsername: values.username,
            ...values,
          })
          .onConflictDoNothing({ target: user.username })
          .returning({ id: user.id });
        if (!created.length) return false;
        await tx.insert(account).values({
          id: crypto.randomUUID(),
          userId: id,
          accountId: id,
          providerId: PASSWORD_LOGIN,
          password: passwordHash,
        });
        await tx.insert(recoveryCode).values({ userId: id, hash: recoveryHash });
        await tx.insert(shiftVersion).values({ userId: id, from: joined, week: DEFAULT_WEEK });
        await tx
          .insert(limitVersion)
          .values({ userId: id, from: monthOf(joined), minutes: DEFAULT_LIMIT });
        return true;
      }),

    async find(id) {
      const [found] = await db
        .select({ id: user.id, username: user.username, role: user.role })
        .from(user)
        .where(eq(user.id, id));
      return found ?? null;
    },

    async passwordHash(id) {
      const [found] = await db
        .select({ hash: account.password })
        .from(account)
        .where(and(eq(account.userId, id), eq(account.providerId, PASSWORD_LOGIN)));
      return found?.hash ?? null;
    },

    setPassword: (id, hash) => db.transaction((tx) => setPassword(tx, id, hash, false)),

    setTemporaryPassword: (id, hash) =>
      db.transaction(async (tx) => {
        await setPassword(tx, id, hash, true);
        await tx.delete(recoveryCode).where(eq(recoveryCode.userId, id));
      }),

    async setRecoveryHash(userId, hash) {
      const values = { hash, createdAt: new Date() };
      await db
        .insert(recoveryCode)
        .values({ userId, ...values })
        .onConflictDoUpdate({ target: recoveryCode.userId, set: values });
    },

    recover: ({ username, oldRecoveryHash, recoveryHash, passwordHash }) =>
      db.transaction(async (tx) => {
        const [found] = await tx
          .select({ id: user.id })
          .from(user)
          .where(eq(user.username, username));
        if (!found) return false;
        const used = await tx
          .update(recoveryCode)
          .set({ hash: recoveryHash, createdAt: new Date() })
          .where(and(eq(recoveryCode.userId, found.id), eq(recoveryCode.hash, oldRecoveryHash)))
          .returning({ userId: recoveryCode.userId });
        if (!used.length) return false;
        await setPassword(tx, found.id, passwordHash, false);
        return true;
      }),

    async rename(id, name, username) {
      try {
        await db
          .update(user)
          .set({ name, username, displayUsername: username, updatedAt: new Date() })
          .where(eq(user.id, id));
        return true;
      } catch (error) {
        if (isTaken(error)) return false;
        throw error;
      }
    },

    async finishSetup(id) {
      await db.update(user).set({ isSetUp: true }).where(eq(user.id, id));
    },

    setActive: (id, isActive, at) =>
      db.transaction(async (tx) => {
        const changed = await tx
          .update(user)
          .set({ isActive })
          .where(and(eq(user.id, id), eq(user.isActive, !isActive)))
          .returning({ id: user.id });
        /* An old tab can ask for what is already done. That must not move the date. */
        if (!changed.length) return;
        if (isActive) {
          await tx
            .update(disabledPeriod)
            .set({ until: at })
            .where(and(eq(disabledPeriod.userId, id), isNull(disabledPeriod.until)));
          return;
        }
        await tx.insert(disabledPeriod).values({ userId: id, from: at });
        await tx.delete(session).where(eq(session.userId, id));
      }),

    async remove(id) {
      await db.delete(user).where(eq(user.id, id));
    },

    async list() {
      const { id, name, username, role, isActive, joined, timeZone } = user;
      const newest = sql<
        string | null
      >`max(greatest(${attendance.punchIn}, ${attendance.punchOut}))`;
      const rows = await db
        .select({
          ...{ id, name, username, role, isActive, joined, timeZone },
          lastPunch: newest,
          records: count(attendance.userId),
        })
        .from(user)
        .leftJoin(attendance, eq(attendance.userId, user.id))
        .groupBy(user.id)
        .orderBy(asc(user.name));
      return rows.map((row) => ({
        ...row,
        lastPunch: row.lastPunch ? new Date(row.lastPunch) : null,
      }));
    },

    async hasAdmin() {
      const found = await db
        .select({ id: user.id })
        .from(user)
        .where(eq(user.role, "admin"))
        .limit(1);
      return found.length > 0;
    },

    async inviteCode() {
      const [found] = await db.select({ code: inviteCode.code }).from(inviteCode);
      return found?.code ?? null;
    },

    async setInviteCode(code) {
      const values = { code, changedAt: new Date() };
      await db
        .insert(inviteCode)
        .values({ id: 1, ...values })
        .onConflictDoUpdate({ target: inviteCode.id, set: values });
    },

    async log(adminId, action, username) {
      await db.insert(adminLog).values({ adminId, action, username });
    },

    together: (work) => db.transaction((tx) => work(createAccountStore(tx))),
  };
}
