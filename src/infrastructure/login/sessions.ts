import { APIError } from "better-auth";
import type { CurrentUser, Sessions } from "@/application/ports";
import { type Auth, DAY, DISABLED, LOGIN_DAYS } from "./auth";

/** `readHeaders` gives the headers of the current request, with the login cookie. */
export function createSessions(auth: Auth, readHeaders: () => Promise<Headers>): Sessions {
  return {
    async current() {
      /* A page cannot set a cookie, so only `renew` makes the login longer. */
      const found = await auth.api.getSession({
        headers: await readHeaders(),
        query: { disableRefresh: true },
      });
      if (!found?.user.isActive) return null;
      const { id, name, username, role, mustChangePassword, isSetUp, timeZone } = found.user;
      const secondsLeft = (new Date(found.session.expiresAt).getTime() - Date.now()) / 1000;
      const isRenewalDue = secondsLeft < (LOGIN_DAYS - 1) * DAY;
      const user = { id, name, username, role, mustChangePassword, isSetUp, timeZone };
      return { ...user, isRenewalDue } as CurrentUser;
    },

    async logIn(username, password) {
      try {
        await auth.api.signInUsername({
          body: { username, password },
          headers: await readHeaders(),
        });
        return "ok";
      } catch (error) {
        if (!(error instanceof APIError)) throw error;
        if (error.body?.code === DISABLED) return "disabled";
        if (error.statusCode >= 500) throw error;
        return "wrong";
      }
    },

    async logOut() {
      await auth.api.signOut({ headers: await readHeaders() });
    },

    async renew() {
      await auth.api.getSession({ headers: await readHeaders() });
    },
  };
}
