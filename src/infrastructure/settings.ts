import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const LOCAL_SECRET = ".data/secret";

/** Settings from the environment. A computer without them gets its own random secret. */
export async function readSettings(env = process.env) {
  const isOnline = Boolean(env.DATABASE_URL);
  const secret = env.BETTER_AUTH_SECRET ?? (isOnline ? undefined : await localSecret());
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET is missing or too short.");
  const host =
    env.VERCEL_ENV === "production" ? env.VERCEL_PROJECT_PRODUCTION_URL : env.VERCEL_BRANCH_URL;
  return {
    secret,
    baseURL: host ? `https://${host}` : "http://localhost:3000",
    isSecure: isOnline,
  };
}

async function localSecret(): Promise<string> {
  try {
    return await readFile(LOCAL_SECRET, "utf8");
  } catch {
    const secret = randomBytes(32).toString("hex");
    await mkdir(".data", { recursive: true });
    await writeFile(LOCAL_SECRET, secret, { mode: 0o600 });
    return secret;
  }
}
