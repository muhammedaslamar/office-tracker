import type { NewAccount } from "@/application/ports";
import { createAccountStore } from "./database/account-store";
import { connectLocal } from "./database/connect";
import { createMembers } from "./database/members";
import { user } from "./database/schema";
import { eq } from "drizzle-orm";

/** A real PostgreSQL in memory, with all tables, for one test file. */
export async function createTestDatabase(start = "2026-06-17T05:41:20Z") {
  const { db, close } = await connectLocal();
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
