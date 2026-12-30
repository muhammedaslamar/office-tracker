import { INVITE_CODE_GROUPS, RECOVERY_CODE_GROUPS } from "@/application/accounts";
import { nameInput, passwordInput, usernameInput } from "@/application/input";
import { toLocal } from "@/domain/local-time";
import { createAccountStore } from "@/infrastructure/database/account-store";
import { secrets } from "@/infrastructure/login/secrets";
import { ask } from "./prompt";
import { run } from "./run";

/** npm run admin:create - makes the first admin. It stops if there is one already. */
void run(async (db) => {
  const store = createAccountStore(db);
  if (await store.hasAdmin())
    throw new Error("There is an admin already. To set a new password, run: npm run admin:reset");

  const name = nameInput.parse(await ask("Name: "));
  const username = usernameInput.parse(await ask("Username: "));
  const password = passwordInput.parse(await ask("Password: ", { isHidden: true }));
  if (password !== (await ask("Password again: ", { isHidden: true })))
    throw new Error("The two passwords are not the same.");

  const recoveryCode = secrets.makeCode(RECOVERY_CODE_GROUPS);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const isCreated = await store.create({
    name,
    username,
    timeZone,
    role: "admin",
    /* The first login asks for the working hours, as for everybody. */
    isSetUp: false,
    joined: toLocal(new Date(), timeZone).date,
    passwordHash: await secrets.hashPassword(password),
    recoveryHash: secrets.hashCode(recoveryCode),
  });
  if (!isCreated) throw new Error("This username is taken. Try another one.");
  if (!(await store.inviteCode())) await store.setInviteCode(secrets.makeCode(INVITE_CODE_GROUPS));

  console.log(
    `\nThe admin "${username}" is ready. Log in on the website to set your working hours.`,
  );
  console.log(`Recovery code, shown only once: ${recoveryCode}`);
  console.log("The invite code for new people is on the page Admin, Users.");
});
