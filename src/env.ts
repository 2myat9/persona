type EnvName =
  | "DATABASE_URL"
  | "TEST_DATABASE_URL"
  | "PASSPHRASE"
  | "SESSION_SECRET";

export function requireEnv(name: EnvName): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name}. See .env.example for the full list.`,
    );
  }
  return value;
}
