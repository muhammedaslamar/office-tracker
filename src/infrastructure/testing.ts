import type { NewAccount } from "@/application/ports";
import { createAccountStore } from "./database/account-store";
import { connect, connectLocal, type Connection, MIGRATIONS } from "./database/connect";
import { createMembers } from "./database/members";
import * as schema from "./database/schema";
import { eq, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

const { user } = schema;

const { TEST_DATABASE_URL } = process.env;

async function connectServer(url: string): Promise<Connection> {
  const name = `test_${crypto.randomUUID().replaceAll("-", "")}`;
  const server = await connect(url);
  await server.db.execute(sql.raw(`create database ${name}`));
  const { db, close } = await connect(Object.assign(new URL(url), { pathname: name }).href);
  await migrate(db as NodePgDatabase<typeof schema>, { migrationsFolder: MIGRATIONS });
  return {
    db,
    close: async () => {
      await close();
      await server.db.execute(sql.raw(`drop database ${name}`));
      await server.close();
    },
  };
}

/**
 * An empty database with all tables, for one test file. It lives in memory, or on the PostgreSQL server of
 * TEST_DATABASE_URL. That server uses the same driver as the website online.
 */
export async function createTestDatabase(start = "2026-06-17T05:41:20Z") {
  const { db, close } = await (TEST_DATABASE_URL
    ? connectServer(TEST_DATABASE_URL)
    : connectLocal());
  const time = { now: new Date(start) };
  const clock = { now: () => time.now };
  const accounts = createAccountStore(db);
  const members = createMembers(db, clock);

  /** Adds a made-up person and gives back the id. */
  async function addPerson(username: string, values: Partial<NewAccount> = {}) {
    await accounts.create({
      name: `Sample ${username}`,
      username,
      role: "user",
      isSetUp: true,
      timeZone: "Asia/Dubai",
      joined: "2026-06-01",
      passwordHash: "hash",
      recoveryHash: `recovery-${username}`,
      ...values,
    });
    const [{ id }] = await db.select({ id: user.id }).from(user).where(eq(user.username, username));
    return id;
  }

  const setTime = (iso: string) => (time.now = new Date(iso));
  return { db, close, clock, setTime, accounts, members, addPerson };
}
