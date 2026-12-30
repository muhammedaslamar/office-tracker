import type { Clock } from "@/application/ports";

/**
 * The clock of the server. Browser tests can start it at a chosen time with TEST_NOW.
 * TEST_NOW never works together with an online database.
 */
export function createClock({ TEST_NOW, DATABASE_URL } = process.env): Clock {
  if (!TEST_NOW || DATABASE_URL) return { now: () => new Date() };
  const shift = new Date(TEST_NOW).getTime() - Date.now();
  return { now: () => new Date(Date.now() + shift) };
}
