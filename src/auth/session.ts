import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireEnv } from "@/env";
import {
  createSessionToken,
  isValidSessionToken,
  SESSION_COOKIE,
} from "./session-token";

const SESSION_LIFETIME_MS = 365 * 24 * 60 * 60 * 1000;

export async function startSession(): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
  const token = createSessionToken(expiresAt, requireEnv("SESSION_SECRET"));

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Redirects to the login page unless the request carries a valid session. */
export async function requireSession(): Promise<void> {
  // Expiry depends on the current time, so this must run on every request
  // rather than be prerendered.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidSessionToken(token, requireEnv("SESSION_SECRET"), new Date())) {
    redirect("/login");
  }
}
