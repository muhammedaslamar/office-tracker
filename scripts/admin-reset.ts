import { and, eq } from "drizzle-orm";
import { logInKey, RECOVERY_CODE_GROUPS } from "@/application/accounts";
import { passwordInput } from "@/application/input";
import { createAccountStore } from "@/infrastructure/database/account-store";
import { createAttempts } from "@/infrastructure/database/attempts";
import { user } from "@/infrastructure/database/schema";
import { secrets } from "@/infrastructure/login/secrets";
import { ask } from "./prompt";
import { run } from "./run";

/** npm run admin:reset - sets a new password for an admin who has no recovery code. */
void run(async (db) => {
  const username = (await ask("Username of the admin: ")).toLowerCase();
  const [admin] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.username, username), eq(user.role, "admin")));
  if (!admin) throw new Error("There is no admin with this username.");

  const password = passwordInput.parse(await ask("New password: ", { isHidden: true }));
  if (password !== (await ask("New password again: ", { isHidden: true })))
    throw new Error("The two passwords are not the same.");
  const recoveryCode = secrets.makeCode(RECOVERY_CODE_GROUPS);
  const store = createAccountStore(db);
  await store.setPassword(admin.id, await secrets.hashPassword(password));
  await store.setRecoveryHash(admin.id, secrets.hashCode(recoveryCode));
  await createAttempts(db, { now: () => new Date() }).clear(logInKey(username));
  console.log("\nThe password is changed, and every phone is logged out.");
  console.log(`New recovery code, shown only once: ${recoveryCode}`);
});
