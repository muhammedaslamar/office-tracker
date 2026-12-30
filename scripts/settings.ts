import { existsSync } from "node:fs";

const FILE = ".env.local";

/** Next.js reads this file by itself, but commands do not. Settings that are there already win. */
export function loadSettings(): void {
  if (existsSync(FILE)) process.loadEnvFile(FILE);
}
