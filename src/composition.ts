import "server-only";
import { headers } from "next/headers";
import { createAccounts } from "@/application/accounts";
import { createUserAdmin } from "@/application/user-admin";
import { createClock } from "@/infrastructure/clock";
import { createAccountStore } from "@/infrastructure/database/account-store";
import { createAttempts } from "@/infrastructure/database/attempts";
import { connect } from "@/infrastructure/database/connect";
import { createMembers } from "@/infrastructure/database/members";
import { createAuth } from "@/infrastructure/login/auth";
import { secrets } from "@/infrastructure/login/secrets";
import { createSessions } from "@/infrastructure/login/sessions";
import { readSettings } from "@/infrastructure/settings";

/** The start-up file: the only place that connects the outside parts to the use cases. */
async function start() {
  const { db } = await connect();
  const clock = createClock();
  const store = createAccountStore(db);
  const auth = createAuth(db, await readSettings());
  const sessions = createSessions(auth, headers);
  const attempts = createAttempts(db, clock);
  return {
    clock,
    sessions,
    store,
    members: createMembers(db, clock),
    accounts: createAccounts({ store, sessions, secrets, attempts, clock }),
    userAdmin: createUserAdmin({ store, secrets }),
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
