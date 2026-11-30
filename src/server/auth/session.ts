/**
 * Session shared by every feature: a stateless JWT (HS256, signed with
 * `SESSION_SECRET` via `jose`) stored in an httpOnly cookie.
 *
 * The token is signed, not encrypted. It only carries the signed-in person's
 * own name and email, and the cookie is httpOnly, so that is acceptable and it
 * lets the header render without a database query on every page.
 *
 * Keep these signatures stable: the API context, the platform header and the
 * product feedback flow depend on them.
 */
import { errors as joseErrors, jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";

/** Data carried by the session cookie (enough to render the header without a DB query). */
export type Session = {
  accountId: string;
  firstName: string;
  lastName: string;
  email: string;
};

export const SESSION_COOKIE_NAME = "session";

/** Sessions last 7 days and are not renewed automatically. */
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export const SESSION_SECRET_MIN_LENGTH = 32;

const ALGORITHM = "HS256";

/** Thrown when `SESSION_SECRET` is missing or too short (a deployment error). */
export class SessionSecretError extends Error {
  constructor() {
    super(
      `SESSION_SECRET must be set to at least ${SESSION_SECRET_MIN_LENGTH} characters ` +
        "(generate one with `openssl rand -base64 32`)",
    );
    this.name = "SessionSecretError";
  }
}

/** Read on every use (cheap), so the secret can come from the runtime environment. */
function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < SESSION_SECRET_MIN_LENGTH) {
    throw new SessionSecretError();
  }
  return new TextEncoder().encode(secret);
}

/** Signs a session token. Throws `SessionSecretError` when the secret is misconfigured. */
export async function signSessionToken(session: Session): Promise<string> {
  return new SignJWT({
    firstName: session.firstName,
    lastName: session.lastName,
    email: session.email,
  })
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(session.accountId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Verifies a session token. Returns `null` for a missing, malformed, tampered
 * or expired token; only a misconfigured secret throws.
 */
export async function verifySessionToken(
  token: string | undefined | null,
): Promise<Session | null> {
  if (!token) return null;
  const key = getSecretKey();

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: [ALGORITHM],
    });
    const { sub, firstName, lastName, email } = payload;
    if (
      typeof sub !== "string" ||
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof email !== "string"
    ) {
      return null;
    }
    return { accountId: sub, firstName, lastName, email };
  } catch (error) {
    if (error instanceof joseErrors.JOSEError) return null;
    throw error;
  }
}

/** Builds the full `Set-Cookie` header value for a new session. */
export async function createSessionCookie(session: Session): Promise<string> {
  const token = await signSessionToken(session);
  const attributes = [
    `${SESSION_COOKIE_NAME}=${token}`,
    "Path=/",
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  return attributes.join("; ");
}

/** Returns the value of a cookie from a raw `cookie` request header. */
function getCookieValue(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return null;
}

/**
 * Reads and verifies the session from a request's `cookie` header.
 * Never throws for a bad token (returns `null`); a misconfigured
 * `SESSION_SECRET` throws `SessionSecretError` so the deployment fails loudly.
 */
export async function readSessionFromRequest(
  req: Request,
): Promise<Session | null> {
  return verifySessionToken(
    getCookieValue(req.headers.get("cookie"), SESSION_COOKIE_NAME),
  );
}

/**
 * Reads and verifies the current session in Server Components (deduplicated
 * per request). Reads `cookies()`, so with Cache Components the caller must
 * render inside a `<Suspense>` boundary. Never throws for a bad token
 * (returns `null`); a misconfigured `SESSION_SECRET` throws `SessionSecretError`.
 */
export const getCurrentSession = cache(async (): Promise<Session | null> => {
  const cookieStore = await cookies();
  return verifySessionToken(cookieStore.get(SESSION_COOKIE_NAME)?.value);
});
