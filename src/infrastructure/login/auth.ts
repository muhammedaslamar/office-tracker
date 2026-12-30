import { APIError, betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import type { Database } from "../database/connect";
import * as schema from "../database/schema";

export const DAY = 24 * 60 * 60;
export const LOGIN_DAYS = 90;
export const DISABLED = "ACCOUNT_DISABLED";

interface Options {
  secret: string;
  baseURL: string;
  isSecure: boolean;
}

/**
 * Better Auth checks passwords and keeps the sessions. Its own web addresses are not published:
 * every login goes through our server actions, which check the invite code and count the tries.
 */
export function createAuth(db: Database, { secret, baseURL, isSecure }: Options) {
  const ownField = { required: true, input: false } as const;
  return betterAuth({
    secret,
    baseURL,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, disableSignUp: true },
    user: {
      additionalFields: {
        role: { type: "string", ...ownField },
        isActive: { type: "boolean", ...ownField },
        mustChangePassword: { type: "boolean", ...ownField },
        isSetUp: { type: "boolean", ...ownField },
        timeZone: { type: "string", ...ownField },
        joined: { type: "string", ...ownField },
      },
    },
    session: { expiresIn: LOGIN_DAYS * DAY, updateAge: DAY },
    advanced: {
      useSecureCookies: isSecure,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
    },
    databaseHooks: {
      session: {
        create: {
          before: async ({ userId }) => {
            const [owner] = await db
              .select({ isActive: schema.user.isActive })
              .from(schema.user)
              .where(eq(schema.user.id, userId));
            if (!owner?.isActive) throw new APIError("FORBIDDEN", { code: DISABLED });
          },
        },
      },
    },
    /* The details of a problem can hold names and hashes, so only its message goes into the log. */
    logger: { log: (level, message) => console.error(`Better Auth ${level}: ${message}`) },
    telemetry: { enabled: false },
    plugins: [
      username({ usernameValidator: (value) => /^[a-z0-9._-]+$/i.test(value) }),
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
