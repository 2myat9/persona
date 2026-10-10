import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "@/db/client";
import { testDatabaseUrl } from "./database";

export default async function setup() {
  const db = createDb(testDatabaseUrl());
  await migrate(db, { migrationsFolder: "./drizzle" });
  await db.$client.end();
}
