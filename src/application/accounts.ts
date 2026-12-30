import { toLocal } from "@/domain/local-time";
import {
  changePasswordInput,
  currentPasswordInput,
  fieldErrors,
  type FieldErrors,
  logInInput,
  passwordInput,
  recoverInput,
  renameInput,
  signUpInput,
} from "./input";
import { WRONG_LOGIN } from "./messages";
import type { AccountStore, Attempts, Clock, CurrentUser, Secrets, Sessions } from "./ports";

export type FormResult<T = object> = ({ errors?: undefined } & T) | { errors: FieldErrors };

export const RECOVERY_CODE_GROUPS = 4;
/** Counts the login tries for one username. */
export const logInKey = (username: string) => `log-in:user:${username}`;
export const INVITE_CODE_GROUPS = 2;

const TOO_MANY = "Too many tries. Wait 15 minutes, then try again.";

interface Needs {
  store: AccountStore;
  sessions: Sessions;
  secrets: Secrets;
  attempts: Attempts;
  clock: Clock;
}

/** Everything people do with their own account. `address` is the network address of the request. */
export function createAccounts({ store, sessions, secrets, attempts, clock }: Needs) {
  /** The limit for one username is strict. Friends in one office share an address, so that one is loose. */
  const mayTry = async (action: string, username: string, address: string) =>
    (await attempts.take(`${action}:address:${address}`, 60, 15)) &&
    (await attempts.take(`${action}:user:${username}`, 5, 15));

  return {
    async signUp(input: unknown, address: string): Promise<FormResult<{ recoveryCode: string }>> {
      const parsed = signUpInput.safeParse(input);
      if (!parsed.success) return { errors: fieldErrors(parsed.error) };
      if (!(await attempts.take(`sign-up:address:${address}`, 30, 15)))
        return { errors: { form: TOO_MANY } };

      const { name, username, password, inviteCode, timeZone } = parsed.data;
      const wanted = await store.inviteCode();
      const isInvited =
        wanted !== null && secrets.hashCode(inviteCode) === secrets.hashCode(wanted);
      if (!isInvited)
        return {
          errors: {
            inviteCode:
              "This invite code does not work. Check it, or ask your admin for a new one.",
          },
        };

      const recoveryCode = secrets.makeCode(RECOVERY_CODE_GROUPS);
      const isCreated = await store.create({
        name,
        username,
        timeZone,
        role: "user",
        isSetUp: false,
        joined: toLocal(clock.now(), timeZone).date,
        passwordHash: await secrets.hashPassword(password),
        recoveryHash: secrets.hashCode(recoveryCode),
      });
      if (!isCreated) return { errors: { username: "This username is taken. Try another one." } };
      await sessions.logIn(username, password);
      return { recoveryCode };
    },

    async logIn(input: unknown, address: string): Promise<FormResult> {
      const parsed = logInInput.safeParse(input);
      if (!parsed.success) return { errors: fieldErrors(parsed.error) };
      const { username, password } = parsed.data;
      if (!(await mayTry("log-in", username, address))) return { errors: { form: TOO_MANY } };

      const result = await sessions.logIn(username, password);
      if (result === "wrong") return { errors: { form: WRONG_LOGIN } };
      await attempts.clear(logInKey(username));
      if (result === "disabled")
        return { errors: { form: "This account is disabled. Ask your admin." } };
      return {};
    },

    /** Sets a new password with the recovery code, and gives a new code. */
    async recover(input: unknown, address: string): Promise<FormResult<{ recoveryCode: string }>> {
      const parsed = recoverInput.safeParse(input);
      if (!parsed.success) return { errors: fieldErrors(parsed.error) };
      const { username, recoveryCode: oldCode, password } = parsed.data;
      if (!(await mayTry("recover", username, address))) return { errors: { form: TOO_MANY } };

      const recoveryCode = secrets.makeCode(RECOVERY_CODE_GROUPS);
      const isDone = await store.recover({
        username,
        oldRecoveryHash: secrets.hashCode(oldCode),
        recoveryHash: secrets.hashCode(recoveryCode),
        passwordHash: await secrets.hashPassword(password),
      });
      if (!isDone) return { errors: { form: "Username or recovery code is not correct" } };
      await attempts.clear(`recover:user:${username}`);
      await attempts.clear(logInKey(username));
      return { recoveryCode };
    },

    /** Logs out every other phone. This one stays logged in with a new session. */
    async changePassword(user: CurrentUser, input: unknown): Promise<FormResult> {
      const parsed = changePasswordInput.safeParse(input);
      if (!parsed.success) return { errors: fieldErrors(parsed.error) };
      const problem = await checkPassword(user, parsed.data.current);
      if (problem) return { errors: { current: problem } };
      await replacePassword(user, parsed.data.password);
      return {};
    },

    /** The first login with a password from the admin. That reset also ended the old recovery code. */
    async replaceTemporaryPassword(
      user: CurrentUser,
      input: unknown,
    ): Promise<FormResult<{ recoveryCode: string }>> {
      const parsed = passwordInput.safeParse(input);
      if (!parsed.success) return { errors: { password: parsed.error.issues[0].message } };
      if (!user.mustChangePassword)
        return { errors: { password: "Change your password in Settings." } };
      const hash = await store.passwordHash(user.id);
      if (hash && (await secrets.verifyPassword(parsed.data, hash)))
        return {
          errors: { password: "Choose a password that is different from the current one." },
        };
      const recoveryCode = await newRecoveryCode(user);
      await replacePassword(user, parsed.data);
      return { recoveryCode };
    },

    /** Asks for the password, so that an unlocked phone is not enough to take over the account. */
    async makeRecoveryCode(
      user: CurrentUser,
      input: unknown,
    ): Promise<FormResult<{ recoveryCode: string }>> {
      const parsed = currentPasswordInput.safeParse(input);
      if (!parsed.success) return { errors: { current: parsed.error.issues[0].message } };
      const problem = await checkPassword(user, parsed.data);
      if (problem) return { errors: { current: problem } };
      return { recoveryCode: await newRecoveryCode(user) };
    },

    async rename(user: CurrentUser, input: unknown): Promise<FormResult> {
      const parsed = renameInput.safeParse(input);
      if (!parsed.success) return { errors: fieldErrors(parsed.error) };
      const isDone = await store.rename(user.id, parsed.data.name, parsed.data.username);
      return isDone ? {} : { errors: { username: "This username is taken. Try another one." } };
    },
  };

  /** The problem with a typed current password, if there is one. */
  async function checkPassword(user: CurrentUser, typed: string): Promise<string | undefined> {
    if (!(await attempts.take(`password:user:${user.id}`, 5, 15))) return TOO_MANY;
    const hash = await store.passwordHash(user.id);
    if (!hash || !(await secrets.verifyPassword(typed, hash)))
      return "Current password is not correct.";
    await attempts.clear(`password:user:${user.id}`);
  }

  async function newRecoveryCode(user: CurrentUser): Promise<string> {
    const code = secrets.makeCode(RECOVERY_CODE_GROUPS);
    await store.setRecoveryHash(user.id, secrets.hashCode(code));
    return code;
  }

  async function replacePassword(user: CurrentUser, password: string) {
    await store.setPassword(user.id, await secrets.hashPassword(password));
    await sessions.logIn(user.username, password);
  }
}

export type Accounts = ReturnType<typeof createAccounts>;
