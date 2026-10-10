import { createHmac, timingSafeEqual } from "node:crypto";

// A session token is "<expiry in ms since the epoch>.<signature>". There is no
// user to identify, so the signed expiry is the whole session.

export const SESSION_COOKIE = "persona_session";

function sign(expiresAt: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(expiresAt).digest();
}

export function createSessionToken(expiresAt: Date, secret: string): string {
  const expiry = String(expiresAt.getTime());
  return `${expiry}.${sign(expiry, secret).toString("base64url")}`;
}

export function isValidSessionToken(
  token: string | undefined,
  secret: string,
  now: Date,
): boolean {
  if (!token) return false;

  const [expiry, signature, ...rest] = token.split(".");
  if (!/^\d+$/.test(expiry) || !signature || rest.length > 0) return false;

  const expected = sign(expiry, secret);
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return false;
  }

  return Number(expiry) > now.getTime();
}
