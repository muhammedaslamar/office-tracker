import { INVITE_CODE_GROUPS } from "./accounts";
import type { AccountStore, CurrentUser, Secrets } from "./ports";

const NOT_FOUND = { problem: "This person was not found. The account may have been deleted." };
type Result<T = object> = ({ problem?: undefined } & T) | { problem: string };

/** What an admin can do with the accounts of other people. Every step is written to the log. */
export function createUserAdmin({ store, secrets }: { store: AccountStore; secrets: Secrets }) {
  /** Only normal users can be changed here, never an admin. */
  const findUser = async (id: string) => {
    const account = await store.find(id);
    return account?.role === "user" ? account : null;
  };

  return {
    async resetPassword(admin: CurrentUser, id: string): Promise<Result<{ password: string }>> {
      const user = await findUser(id);
      if (!user) return NOT_FOUND;
      const password = secrets.makeCode(3);
      await store.setPassword(id, await secrets.hashPassword(password), { mustChange: true });
      await store.log(admin.id, "reset password", user.username);
      return { password };
    },

    async setActive(admin: CurrentUser, id: string, isActive: boolean): Promise<Result> {
      const user = await findUser(id);
      if (!user) return NOT_FOUND;
      await store.setActive(id, isActive);
      await store.log(admin.id, isActive ? "enable" : "disable", user.username);
      return {};
    },

    async remove(admin: CurrentUser, id: string, typedUsername: string): Promise<Result> {
      const user = await findUser(id);
      if (!user) return NOT_FOUND;
      if (typedUsername.trim() !== user.username)
        return { problem: "The username does not match." };
      await store.remove(id);
      await store.log(admin.id, "delete", user.username);
      return {};
    },

    async changeInviteCode(admin: CurrentUser): Promise<string> {
      const code = secrets.makeCode(INVITE_CODE_GROUPS);
      await store.setInviteCode(code);
      await store.log(admin.id, "change invite code");
      return code;
    },
  };
}
