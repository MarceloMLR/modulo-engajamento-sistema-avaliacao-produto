/**
 * Session contract shared by every feature.
 *
 * FOUNDATION STUB: the real implementation (signed JWT in an httpOnly cookie)
 * is provided by the sign-in feature. Until then nobody is ever signed in.
 * Keep these signatures stable: the API context, the platform header and the
 * product feedback flow depend on them.
 */

/** Data carried by the session cookie (enough to render the header without a DB query). */
export type Session = {
  accountId: string;
  firstName: string;
  lastName: string;
  email: string;
};

export const SESSION_COOKIE_NAME = "session";

/** Builds the full `Set-Cookie` header value for a new session. */
export async function createSessionCookie(_session: Session): Promise<string> {
  throw new Error("Not implemented: provided by the sign-in feature");
}

/** Reads and verifies the session from a request's `cookie` header. Never throws. */
export async function readSessionFromRequest(
  _req: Request,
): Promise<Session | null> {
  return null;
}

/** Reads and verifies the current session in Server Components. Never throws. */
export async function getCurrentSession(): Promise<Session | null> {
  return null;
}
