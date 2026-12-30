import { eq } from "drizzle-orm";
import { datesBetween, monthOf } from "@/domain/calendar-date";
import type { Entry } from "@/domain/day";
import { toInstant } from "@/domain/local-time";
import { expectedTimes, shiftOn } from "@/domain/schedule";
import { createAccountStore } from "@/infrastructure/database/account-store";
import type { Database } from "@/infrastructure/database/connect";
import { createMembers } from "@/infrastructure/database/members";
import { attendance, user } from "@/infrastructure/database/schema";
import { secrets } from "@/infrastructure/login/secrets";
import {
  DEMO_ADMIN,
  DEMO_ADMIN_DAYS,
  DEMO_HOLIDAY,
  DEMO_INVITE_CODE,
  DEMO_PASSWORD,
  DEMO_PEOPLE,
  DEMO_TODAY,
  type DemoPerson,
  OFFICE,
} from "./demo-people";
import { run } from "./run";

const TIME_ZONE = "Asia/Dubai";
const JOINED = "2026-05-01";

/** npm run demo:seed - fills an empty local database with made-up people. */
void run(async (db) => {
  if (process.env.DATABASE_URL) throw new Error("Demo data is only for the local database.");
  if ((await db.select().from(user).limit(1)).length) {
    if (process.argv.includes("--keep"))
      return console.log("The made-up people from last time are still there.");
    throw new Error("The local database is not empty, so nothing was changed.");
  }
  const store = createAccountStore(db);
  await store.setInviteCode(DEMO_INVITE_CODE);
  const passwordHash = await secrets.hashPassword(DEMO_PASSWORD);
  const account = { passwordHash, recoveryHash: "", isSetUp: true, timeZone: TIME_ZONE };
  await store.create({ ...account, ...DEMO_ADMIN, role: "admin", joined: JOINED });
  await addAttendance(db, DEMO_ADMIN.username, DEMO_ADMIN_DAYS, DEMO_PEOPLE.length);
  for (const [index, person] of DEMO_PEOPLE.entries()) {
    const username = person.name.toLowerCase().replace(" ", ".");
    await store.create({ ...account, name: person.name, username, role: "user", joined: JOINED });
    await addAttendance(db, username, person, index);
  }
  console.log(`${DEMO_PEOPLE.length} made-up people are ready. See scripts/demo-people.ts.`);
});

async function addAttendance(db: Database, username: string, person: DemoPerson, index: number) {
  const [{ id }] = await db.select({ id: user.id }).from(user).where(eq(user.username, username));
  const members = createMembers(db, { now: () => new Date(`${DEMO_TODAY}T08:00:00Z`) });
  const shift = person.shift ?? OFFICE;
  const week = { mon: shift, tue: shift, wed: shift, thu: shift, fri: shift, sat: null, sun: null };
  await members.change(id, () => ({
    change: { kind: "shifts", versions: [{ from: JOINED, week }] },
  }));
  const holiday = { kind: "holiday" as const, name: DEMO_HOLIDAY.name };
  await members.change(id, () => ({
    change: { kind: "special-day", date: DEMO_HOLIDAY.date, day: holiday },
  }));

  const member = await members.find(id);
  if (!member) return;
  for (const date of datesBetween(JOINED, DEMO_TODAY)) {
    const shiftOfDay = shiftOn(member.schedule, date);
    const entry = shiftOfDay && makeEntry(person, index, date);
    if (!entry) continue;
    await db.insert(attendance).values({
      userId: id,
      date,
      punchIn: entry.in == null ? null : toInstant(date, entry.in, TIME_ZONE),
      punchOut: entry.out == null ? null : toInstant(date, entry.out, TIME_ZONE),
      leave: entry.leave,
      edited: entry.edited,
    });
  }
  if (person.isDisabled)
    await createAccountStore(db).setActive(id, false, new Date("2026-06-17T04:00:00Z"));
}

/** The same small differences between days as in the design. */
function makeEntry(person: DemoPerson, index: number, date: string): Entry | null {
  const shift = person.shift ?? OFFICE;
  const key = date.slice(5);
  const day = Number(date.slice(8));
  const leave = person.leave?.[key];
  if (leave === "full") return { leave };
  if (date === DEMO_TODAY && person.isNotIn) return null;
  const late = person[monthOf(date) === "2026-05" ? "may" : "june"][day];
  const { start } = expectedTimes(shift, leave);
  const hasOut = date < DEMO_TODAY && !person.noOut?.includes(key);
  return {
    in: late ? start + late : start - 1 - ((day * 7 + index * 5) % 13),
    ...(hasOut && { out: shift.end + ((day * 3 + index) % 15) }),
    ...(leave && { leave }),
    ...(person.edited?.[key] && { edited: person.edited[key] }),
  };
}
