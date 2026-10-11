import "server-only";
import { createApplication, type Application } from "@/application";
import { requireSession } from "@/auth/session";
import { createDb, type Db } from "@/db/client";
import { requireEnv } from "@/env";

// Kept on globalThis so development hot reloads reuse one connection pool.
const globalForDb = globalThis as typeof globalThis & { personaDb?: Db };

/**
 * The only way screens and server actions reach the application layer, so
 * nothing reads or writes data without a session.
 */
export async function getApplication(): Promise<Application> {
  await requireSession();
  globalForDb.personaDb ??= createDb(requireEnv("DATABASE_URL"));
  return createApplication({
    db: globalForDb.personaDb,
    clock: () => new Date(),
  });
}
