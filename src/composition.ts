import "server-only";
import { cookies, headers } from "next/headers";
import { createAccounts } from "@/application/accounts";
import { createUserAdmin } from "@/application/user-admin";
import { createClock } from "@/infrastructure/clock";
import { createAccountStore } from "@/infrastructure/database/account-store";
import { createAttempts } from "@/infrastructure/database/attempts";
import { connect } from "@/infrastructure/database/connect";
import { createMembers } from "@/infrastructure/database/members";
import { writeWorkbook } from "@/infrastructure/excel";
import { createAuth } from "@/infrastructure/login/auth";
import { secrets } from "@/infrastructure/login/secrets";
import { createSessions } from "@/infrastructure/login/sessions";
import { readSettings } from "@/infrastructure/settings";

/** The request with its newest cookies. A login in this same request has changed them already. */
async function requestHeaders(): Promise<Headers> {
  const request = new Headers(await headers());
  request.set("cookie", (await cookies()).toString());
  return request;
}

/** The start-up file: the only place that connects the outside parts to the use cases. */
async function start() {
  const { db } = await connect();
  const clock = createClock();
  const store = createAccountStore(db);
  const auth = createAuth(db, await readSettings());
  const sessions = createSessions(auth, requestHeaders);
  const attempts = createAttempts(db, clock);
  return {
    clock,
    writeWorkbook,
    sessions,
    store,
    members: createMembers(db, clock),
    accounts: createAccounts({ store, sessions, secrets, attempts, clock }),
    userAdmin: createUserAdmin({ store, secrets, attempts, clock }),
  };
}

type Services = Awaited<ReturnType<typeof start>>;

/* While developing, files load again after each change. The database must be opened only once. */
const shared = globalThis as { officeTracker?: Promise<Services> };

export function services(): Promise<Services> {
  shared.officeTracker ??= start().catch((error) => {
    shared.officeTracker = undefined;
    throw error;
  });
  return shared.officeTracker;
}
