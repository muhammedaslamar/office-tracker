import { eq, lt, sql } from "drizzle-orm";
import type { Attempts, Clock } from "@/application/ports";
import type { Database } from "./connect";
import { attempt } from "./schema";

const DAY = 24 * 60 * 60_000;

export function createAttempts(db: Database, clock: Clock): Attempts {
  return {
    async take(key, limit, minutes) {
      const now = clock.now();
      const oldest = new Date(now.getTime() - minutes * 60_000);
      const isOver = lt(attempt.startedAt, oldest);
      const [counted] = await db
        .insert(attempt)
        .values({ key, count: 1, startedAt: now })
        .onConflictDoUpdate({
          target: attempt.key,
          set: {
            count: sql`case when ${isOver} then 1 else ${attempt.count} + 1 end`,
            startedAt: sql`case when ${isOver} then excluded.started_at else ${attempt.startedAt} end`,
          },
        })
        .returning({ count: attempt.count });
      if (counted.count === 1)
        await db.delete(attempt).where(lt(attempt.startedAt, new Date(now.getTime() - DAY)));
      return counted.count <= limit;
    },

    async clear(key) {
      await db.delete(attempt).where(eq(attempt.key, key));
    },
  };
}
