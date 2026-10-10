import "../load-env";
import { createDb } from "../src/db/client";
import { seedActivities } from "../src/db/seed";
import { requireEnv } from "../src/env";

async function main() {
  const db = createDb(requireEnv("DATABASE_URL"));
  try {
    const created = await seedActivities(db);
    console.log(
      created > 0
        ? `Seeded ${created} default activities.`
        : "Activities already exist; nothing to seed.",
    );
  } finally {
    await db.$client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
