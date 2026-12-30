import { ZodError } from "zod";
import { connect, type Database } from "@/infrastructure/database/connect";

/** Opens the database, runs one command and closes it. Problems are shown as one line. */
export async function run(command: (db: Database) => Promise<void>): Promise<void> {
  try {
    const { db, close } = await connect();
    try {
      await command(db);
    } finally {
      await close();
    }
  } catch (error) {
    const message = error instanceof ZodError ? error.issues[0].message : (error as Error).message;
    console.error(`\n${message}`);
    process.exitCode = 1;
  }
}
