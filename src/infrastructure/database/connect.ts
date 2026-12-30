import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export interface Connection {
  db: Database;
  close: () => Promise<void>;
}

export const MIGRATIONS = "drizzle";
const IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;
export const LOCAL_FOLDER = ".data/db";

/** An online PostgreSQL when there is an address, or a small one inside the project folder. */
export async function connect(url = process.env.DATABASE_URL): Promise<Connection> {
  if (url) {
    if (process.env.NODE_ENV === "development" && !IS_LOCAL.test(new URL(url).hostname))
      throw new Error(
        "`npm run dev` does not open an online database, to keep real data safe. Remove DATABASE_URL from .env.local.",
      );
    return connectOnline(url);
  }
  if (process.env.NODE_ENV === "production" && !process.env.LOCAL_DATABASE)
    throw new Error("DATABASE_URL is missing.");
  return connectLocal(process.env.LOCAL_DATABASE || LOCAL_FOLDER);
}

async function connectOnline(url: string): Promise<Connection> {
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const pool = new Pool({ connectionString: url, max: 5 });
  /* A sleeping database closes idle connections. The pool opens new ones, so this must not stop the app. */
  pool.on("error", (error) => console.error("Database connection closed:", error.message));
  return { db: drizzle(pool, { schema }), close: () => pool.end() };
}

/** The local database updates its own tables. Without a folder it lives in memory, for tests. */
export async function connectLocal(folder?: string): Promise<Connection> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const unlock = folder ? await (await import("./local-lock")).lockFolder(folder) : () => {};
  const client = await PGlite.create(folder);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return {
    db,
    close: async () => {
      await client.close();
      unlock();
    },
  };
}
