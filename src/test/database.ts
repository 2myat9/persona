import { sql } from "drizzle-orm";
import { createDb, type Db } from "@/db/client";
import { activities, logEntries } from "@/db/schema";
import { requireEnv } from "@/env";

// Tests empty the tables they touch, so they only ever run against the
// database named by TEST_DATABASE_URL, never the app's DATABASE_URL.
export function testDatabaseUrl(): string {
  const url = requireEnv("TEST_DATABASE_URL");
  if (url === process.env.DATABASE_URL) {
    throw new Error(
      "TEST_DATABASE_URL must not be the same database as DATABASE_URL.",
    );
  }
  return url;
}

let db: Db | undefined;

export function testDb(): Db {
  db ??= createDb(testDatabaseUrl());
  return db;
}

export async function resetDatabase(): Promise<void> {
  await testDb().execute(
    sql`truncate table ${logEntries}, ${activities} restart identity`,
  );
}
