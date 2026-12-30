import { INVITE_CODE_GROUPS } from "./accounts";
import type { AccountStore, CurrentUser, Secrets } from "./ports";

type Admin = Pick<CurrentUser, "id" | "role">;
export type AdminResult<T = object> = ({ problem?: undefined } & T) | { problem: string };

/**
 * What an admin can do with the accounts of other people. Every step and its line in the log are saved
 * together. Only normal users can be changed here, never an admin.
 */
export function createUserAdmin({ store, secrets }: { store: AccountStore; secrets: Secrets }) {
  function checkAdmin(admin: Admin) {
    if (admin.role !== "admin") throw new Error("Only an admin can do this.");
  }

  function changeUser(
    admin: Admin,
    id: string,
    action: string,
    work: (store: AccountStore, username: string) => Promise<string | void>,
  ): Promise<AdminResult> {
    checkAdmin(admin);
    return store.together(async (saved) => {
      const user = await saved.find(id);
      if (user?.role !== "user")
        return { problem: "This person was not found. The account may have been deleted." };
      const problem = await work(saved, user.username);
      if (problem) return { problem };
      await saved.log(admin.id, action, user.username);
      return {};
    });
  }

  return {
    async resetPassword(admin: Admin, id: string): Promise<AdminResult<{ password: string }>> {
      const password = secrets.makeCode(3);
      const hash = await secrets.hashPassword(password);
      const result = await changeUser(admin, id, "reset password", (saved) =>
        saved.setTemporaryPassword(id, hash),
      );
      return result.problem === undefined ? { password } : result;
    },

    setActive: (admin: Admin, id: string, isActive: boolean) =>
      changeUser(admin, id, isActive ? "enable" : "disable", (saved) =>
        saved.setActive(id, isActive),
      ),

    remove: (admin: Admin, id: string, typedUsername: string) =>
      changeUser(admin, id, "delete", async (saved, username) => {
        if (typedUsername.trim() !== username) return "The username does not match.";
        await saved.remove(id);
      }),

    changeInviteCode(admin: Admin): Promise<string> {
      checkAdmin(admin);
      const code = secrets.makeCode(INVITE_CODE_GROUPS);
      return store.together(async (saved) => {
        await saved.setInviteCode(code);
        await saved.log(admin.id, "change invite code");
        return code;
      });
    },
  };
}
