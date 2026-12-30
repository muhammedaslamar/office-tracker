import { ZodError } from "zod";
import { connect, type Database, LOCAL_FOLDER } from "@/infrastructure/database/connect";
import { loadSettings } from "./settings";

/** Says where the changes go, without the password in the address. */
function databaseName(): string {
  const { DATABASE_URL, LOCAL_DATABASE } = process.env;
  if (DATABASE_URL) return `online, ${new URL(DATABASE_URL).host}`;
  return `on this computer, ${LOCAL_DATABASE || LOCAL_FOLDER}`;
}

function rootOf(error: Error): Error {
  /* A host with two addresses gives one error for each. */
  if (error instanceof AggregateError) return rootOf(error.errors[0]);
  return error.cause instanceof Error ? rootOf(error.cause) : error;
}

/** Opens the database, runs one command and closes it. Problems are shown as one line. */
export async function run(command: (db: Database) => Promise<void>): Promise<void> {
  try {
    loadSettings();
    console.log(`Database: ${databaseName()}\n`);
    const { db, close } = await connect();
    try {
      await command(db);
    } finally {
      await close();
    }
  } catch (error) {
    /* A database error holds the whole query. The reason is in its cause. */
    const { message } = error instanceof ZodError ? error.issues[0] : rootOf(error as Error);
    console.error(`\n${message}`);
    process.exitCode = 1;
  }
}
