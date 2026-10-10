// Loads .env for tooling that runs outside Next.js (drizzle-kit, the seed
// script, the tests). Next.js loads it by itself. Variables already set in the
// environment win, so hosted environments need no .env file.
import { existsSync } from "node:fs";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}
