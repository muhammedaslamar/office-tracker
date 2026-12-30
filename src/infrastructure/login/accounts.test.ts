import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createAccounts } from "@/application/accounts";
import type { CurrentUser, Sessions } from "@/application/ports";
import { createUserAdmin } from "@/application/user-admin";
import { createAttempts } from "../database/attempts";
import { account, adminLog, attendance, recoveryCode, session, user } from "../database/schema";
import { createTestDatabase } from "../testing";
import { secrets } from "./secrets";
import { eq } from "drizzle-orm";

let test: Awaited<ReturnType<typeof createTestDatabase>>;
let accounts: ReturnType<typeof createAccounts>;
let admin: ReturnType<typeof createUserAdmin>;

/** Checks passwords like the real one, without cookies. The browser tests use the real one. */
const sessions: Sessions = {
  current: async () => null,
  async logIn(username, password) {
    const [found] = await test.db.select().from(user).where(eq(user.username, username));
    const hash = found && (await test.accounts.passwordHash(found.id));
    if (!hash || !(await secrets.verifyPassword(password, hash))) return "wrong";
    return found.isActive ? "ok" : "disabled";
  },
  logOut: async () => {},
  renew: async () => {},
};

const person = (username: string) => ({
  name: "Elin Marsh",
  username,
  password: "a-made-up-password",
  inviteCode: "TEST-CODE",
  timeZone: "Asia/Dubai",
});
const boss = { id: "admin-1", role: "admin" as const };

const asCurrent = (row: Omit<CurrentUser, "isRenewalDue">): CurrentUser => ({
  ...row,
  isRenewalDue: false,
});

async function join(username: string) {
  const result = await accounts.signUp(person(username), "1.1.1.1");
  if (result.errors) throw new Error(JSON.stringify(result.errors));
  const [row] = await test.db.select().from(user).where(eq(user.username, username.toLowerCase()));
  return { recoveryCode: result.recoveryCode, id: row.id, row, user: asCurrent(row) };
}
const addSession = (userId: string) =>
  test.db
    .insert(session)
    .values({ id: crypto.randomUUID(), token: crypto.randomUUID(), userId, expiresAt: new Date() });
const sessionsOf = (userId: string) =>
  test.db.select().from(session).where(eq(session.userId, userId));

beforeAll(async () => {
  test = await createTestDatabase();
  const attempts = createAttempts(test.db, test.clock);
  const needs = { store: test.accounts, sessions, secrets, attempts, clock: test.clock };
  accounts = createAccounts(needs);
  admin = createUserAdmin(needs);
  await test.accounts.setInviteCode("TEST-CODE");
});
afterAll(() => test.close());

describe("sign-up", () => {
  it("creates an account and keeps only hashes", async () => {
    const { id, recoveryCode: code, row } = await join("Elin.Marsh");
    expect(row).toMatchObject({ username: "elin.marsh", role: "user", joined: "2026-06-17" });
    const stored = JSON.stringify([
      await test.db.select().from(account),
      await test.db.select().from(recoveryCode),
      await test.db.select().from(user),
    ]);
    expect(code).toMatch(/^([2-9A-Z]{4}-){3}[2-9A-Z]{4}$/);
    expect(stored).not.toContain(code);
    expect(stored).not.toContain("a-made-up-password");
    expect(await test.accounts.passwordHash(id)).toBeTruthy();
  });

  it("explains what is wrong", async () => {
    const errorsOf = async (change: object) =>
      (await accounts.signUp({ ...person("new.one"), ...change }, "1.1.1.1")).errors;
    expect(await errorsOf({ inviteCode: "WRONG" })).toHaveProperty("inviteCode");
    expect(await errorsOf({ username: "ELIN.marsh" })).toHaveProperty("username");
    expect(await errorsOf({ username: "a b" })).toHaveProperty("username");
    expect(await errorsOf({ password: "short" })).toHaveProperty("password");
    expect(await errorsOf({ timeZone: "Moon/Base" })).toHaveProperty("timeZone");
    expect(await errorsOf({ name: "  " })).toEqual({ name: "Enter your name." });
    expect((await accounts.signUp("text", "1.1.1.1")).errors).toBeTruthy();
  });

  it("does not say that a username exists without a good invite code", async () => {
    const input = { ...person("elin.marsh"), inviteCode: "WRONG" };
    expect((await accounts.signUp(input, "1.1.1.1")).errors).not.toHaveProperty("username");
  });

  it("cannot make an admin", async () => {
    await accounts.signUp({ ...person("sneaky"), role: "admin", isActive: true }, "1.1.1.1");
    const [row] = await test.db.select().from(user).where(eq(user.username, "sneaky"));
    expect(row.role).toBe("user");
  });
});

describe("login", () => {
  beforeEach(() => test.setTime("2026-06-17T05:41:20Z"));

  it("gives the same message for a wrong username and a wrong password", async () => {
    await join("same.words");
    const wrong = await accounts.logIn({ username: "same.words", password: "x" }, "2.2.2.2");
    const unknown = await accounts.logIn({ username: "nobody.here", password: "x" }, "2.2.2.2");
    expect(wrong.errors).toBeTruthy();
    expect(wrong).toEqual(unknown);
  });

  it("refuses hidden characters without an error of the server", async () => {
    const result = await accounts.logIn({ username: "a\0b", password: "x" }, "2.2.2.2");
    expect(result.errors).toHaveProperty("username");
  });

  it("stops after five wrong tries, and opens again after 15 minutes", async () => {
    await join("guess.me");
    const good = { username: "guess.me", password: "a-made-up-password" };
    for (let index = 0; index < 5; index += 1)
      await accounts.logIn({ ...good, password: `wrong${index}` }, `3.3.3.${index}`);
    expect((await accounts.logIn(good, "3.3.3.9")).errors?.form).toMatch("Too many tries");
    test.setTime("2026-06-17T05:57:00Z");
    expect((await accounts.logIn(good, "3.3.3.9")).errors).toBeUndefined();
  });

  it("limits one address too, but less strictly", async () => {
    for (let index = 0; index < 60; index += 1)
      await accounts.logIn({ username: `person${index}`, password: "x" }, "4.4.4.4");
    const blocked = await accounts.logIn({ username: "someone", password: "x" }, "4.4.4.4");
    expect(blocked.errors?.form).toMatch("Too many tries");
  });
});

describe("recovery code", () => {
  it("still works after a stranger tried many wrong ones", async () => {
    const { recoveryCode: code } = await join("not.locked");
    const input = { username: "not.locked", password: "new-password-1" };
    const wrong = { ...input, recoveryCode: "AAAA-BBBB-CCCC-DDDD" };
    const tryWrong = () => accounts.recover(wrong, "6.6.6.6");
    for (let count = 0; count < 60; count += 1) await tryWrong();
    expect((await tryWrong()).errors?.form).toMatch("Too many");
    expect(await accounts.recover({ ...input, recoveryCode: code }, "5.5.5.5")).toHaveProperty(
      "recoveryCode",
    );
  }, 30_000);

  it("sets a new password once, and logs out every phone", async () => {
    const { id, recoveryCode: code } = await join("lost.it");
    await addSession(id);
    const input = {
      username: "lost.it",
      recoveryCode: code.toLowerCase(),
      password: "new-password-1",
    };
    const result = await accounts.recover(input, "5.5.5.5");
    expect(result.errors).toBeUndefined();
    expect(result).toHaveProperty("recoveryCode");
    expect(await sessionsOf(id)).toHaveLength(0);
    expect(await sessions.logIn("lost.it", "new-password-1")).toBe("ok");
    expect(await sessions.logIn("lost.it", "a-made-up-password")).toBe("wrong");
    expect((await accounts.recover(input, "5.5.5.5")).errors).toBeTruthy();
  });

  it("does not work for another person", async () => {
    const { recoveryCode: code } = await join("one.person");
    await join("two.person");
    const input = { username: "two.person", recoveryCode: code, password: "new-password-1" };
    expect((await accounts.recover(input, "5.5.5.5")).errors?.form).toBeTruthy();
  });

  it("is replaced by a new one", async () => {
    const { user: me, recoveryCode: old } = await join("fresh.code");
    expect((await accounts.makeRecoveryCode(me, "wrong")).errors).toHaveProperty("current");
    const made = await accounts.makeRecoveryCode(me, "a-made-up-password");
    if (made.errors) throw new Error("The code was not made.");
    const code = made.recoveryCode;
    const input = { username: "fresh.code", password: "new-password-1" };
    expect(
      (await accounts.recover({ ...input, recoveryCode: old }, "5.5.5.5")).errors,
    ).toBeTruthy();
    expect(
      (await accounts.recover({ ...input, recoveryCode: code }, "5.5.5.5")).errors,
    ).toBeUndefined();
  });
});

describe("password and name", () => {
  it("need the current password, and a new one that is different", async () => {
    const { id, user: me } = await join("change.me");
    await addSession(id);
    const change = (current: string, password: string) =>
      accounts.changePassword(me, { current, password });
    expect((await change("wrong", "new-password-1")).errors).toHaveProperty("current");
    expect((await change("a-made-up-password", "a-made-up-password")).errors).toHaveProperty(
      "password",
    );
    expect((await change("a-made-up-password", "new-password-1")).errors).toBeUndefined();
    expect(await sessionsOf(id)).toHaveLength(0);
  });

  it("cannot take the username of another person", async () => {
    const { user: me } = await join("rename.me");
    await join("taken.name");
    const rename = (username: string) => accounts.rename(me, { name: "Elin Marsh", username });
    expect((await rename("Taken.Name")).errors).toHaveProperty("username");
    expect((await rename("rename.me")).errors).toBeUndefined();
    expect((await rename("Better.Name")).errors).toBeUndefined();
  });
});

describe("admin actions", () => {
  it("give a temporary password that must be changed", async () => {
    const { id, recoveryCode: oldCode } = await join("reset.me");
    await addSession(id);
    const result = await admin.resetPassword(boss, id);
    if (result.problem !== undefined) throw new Error(result.problem);
    expect(await sessionsOf(id)).toHaveLength(0);
    expect(await sessions.logIn("reset.me", result.password)).toBe("ok");
    const [row] = await test.db.select().from(user).where(eq(user.id, id));
    expect(row.mustChangePassword).toBe(true);
    const me = asCurrent(row);
    expect((await accounts.replaceTemporaryPassword(me, result.password)).errors).toBeTruthy();
    const old = { username: "reset.me", recoveryCode: oldCode, password: "stolen-password" };
    expect((await accounts.recover(old, "7.7.7.7")).errors).toBeTruthy();
    expect(await accounts.replaceTemporaryPassword(me, "my-own-password")).toHaveProperty(
      "recoveryCode",
    );
    const [after] = await test.db.select().from(user).where(eq(user.id, id));
    expect(after.mustChangePassword).toBe(false);
    const again = await accounts.replaceTemporaryPassword(asCurrent(after), "third-password");
    expect(again.errors).toBeTruthy();
  });

  it("let a person in again who used up the tries", async () => {
    const { id } = await join("locked.out");
    const tryIt = (password: string) =>
      accounts.logIn({ username: "locked.out", password }, "9.9.9.9");
    for (let count = 0; count < 5; count += 1) await tryIt("wrong-password");
    expect((await tryIt("a-made-up-password")).errors?.form).toMatch("Too many");
    const result = await admin.resetPassword(boss, id);
    if (result.problem !== undefined) throw new Error(result.problem);
    expect((await tryIt(result.password)).errors).toBeUndefined();
  });

  it("disable and enable an account", async () => {
    const { id } = await join("stop.me");
    await addSession(id);
    await admin.setActive(boss, id, false);
    expect((await test.members.find(id))?.disabled).toEqual([{ from: "2026-06-17", until: null }]);
    expect(await sessionsOf(id)).toHaveLength(0);
    expect(await sessions.logIn("stop.me", "a-made-up-password")).toBe("disabled");
    await admin.setActive(boss, id, true);
    expect(await sessions.logIn("stop.me", "a-made-up-password")).toBe("ok");
  });

  it("remember when an account was disabled, also after Enable and Undo", async () => {
    const { id } = await join("long.break");
    const disabled = async () => (await test.members.find(id))?.disabled;
    await admin.setActive(boss, id, false);
    test.setTime("2026-09-15T08:00:00Z");
    await admin.setActive(boss, id, false);
    expect(await disabled()).toEqual([{ from: "2026-06-17", until: null }]);
    await admin.setActive(boss, id, true);
    test.setTime("2026-09-15T08:00:05Z");
    await admin.setActive(boss, id, false);
    expect(await disabled()).toEqual([
      { from: "2026-06-17", until: "2026-09-15" },
      { from: "2026-09-15", until: null },
    ]);
    test.setTime("2026-06-17T05:41:20Z");
  });

  it("delete a person with everything, after the username is typed", async () => {
    const { id } = await join("delete.me");
    expect((await admin.remove(boss, id, "wrong")).problem).toBeTruthy();
    expect((await admin.remove(boss, id, "delete.me")).problem).toBeUndefined();
    expect(await test.members.find(id)).toBeNull();
    expect(await test.accounts.passwordHash(id)).toBeNull();
  });

  it("never touch an admin account", async () => {
    const id = await test.addPerson("the.admin", { role: "admin" });
    expect((await admin.resetPassword(boss, id)).problem).toBeTruthy();
    expect((await admin.setActive(boss, id, false)).problem).toBeTruthy();
    expect((await admin.remove(boss, id, "the.admin")).problem).toBeTruthy();
  });

  it("start from a list with the newest punch of each person", async () => {
    const { id } = await join("in.list");
    const punchIn = new Date("2026-06-16T18:00:00Z");
    const punchOut = new Date("2026-06-17T02:00:00Z");
    await test.db.insert(attendance).values([
      { userId: id, date: "2026-06-16", punchIn, punchOut },
      { userId: id, date: "2026-06-18", leave: "full" },
    ]);
    const { id: newId } = await join("never.in");
    const list = await test.accounts.list();
    expect(list.find((row) => row.id === id)).toMatchObject({ lastPunch: punchOut, records: 2 });
    expect(list.find((row) => row.id === newId)).toMatchObject({ lastPunch: null, records: 0 });
  });

  it("work only for an admin", async () => {
    const { id, user: me } = await join("not.admin");
    await expect(admin.resetPassword(me, id)).rejects.toThrow("Only an admin");
    expect(() => admin.setActive(me, id, false)).toThrow("Only an admin");
    expect(() => admin.changeInviteCode(me)).toThrow("Only an admin");
  });

  it("change the invite code and stop the old one", async () => {
    const code = await admin.changeInviteCode(boss);
    expect((await accounts.signUp(person("too.late"), "6.6.6.6")).errors).toHaveProperty(
      "inviteCode",
    );
    const input = { ...person("on.time"), inviteCode: code.toLowerCase() };
    expect((await accounts.signUp(input, "6.6.6.6")).errors).toBeUndefined();
  });

  it("are written to the log, without passwords", async () => {
    const rows = await test.db.select().from(adminLog);
    expect(rows).toContainEqual(
      expect.objectContaining({ adminId: "admin-1", action: "delete", username: "delete.me" }),
    );
    expect(rows.map((row) => row.action)).toEqual(
      expect.arrayContaining(["reset password", "disable", "enable", "change invite code"]),
    );
  });
});
