import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { SignJWT } from "jose";

// `cookies()` only works inside a Next.js request; stub it for getCurrentSession.
let requestCookies = new Map<string, string>();
mock.module("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = requestCookies.get(name);
      return value === undefined ? undefined : { name, value };
    },
  }),
}));

const {
  createSessionCookie,
  getCurrentSession,
  readSessionFromRequest,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  SessionSecretError,
  signSessionToken,
  verifySessionToken,
} = await import("./session");

const SECRET = "test-secret-with-at-least-32-characters!";

const session = {
  accountId: "acc_ana",
  firstName: "Ana",
  lastName: "Silva",
  email: "ana@example.com",
};

const requestWithCookie = (cookie?: string) =>
  new Request("http://localhost/api/v1/anything", {
    headers: cookie ? { cookie } : {},
  });

/** Extracts the token from a `Set-Cookie` header value. */
const tokenFrom = (setCookie: string) =>
  setCookie.split(";")[0]?.slice(`${SESSION_COOKIE_NAME}=`.length) ?? "";

describe("session", () => {
  const originalSecret = process.env.SESSION_SECRET;
  const originalNodeEnv = process.env.NODE_ENV;

  beforeEach(() => {
    process.env.SESSION_SECRET = SECRET;
    requestCookies = new Map();
  });

  afterEach(() => {
    process.env.SESSION_SECRET = originalSecret;
    Object.assign(process.env, { NODE_ENV: originalNodeEnv });
  });

  test("signs a cookie that reads back as the same session", async () => {
    const setCookie = await createSessionCookie(session);

    const read = await readSessionFromRequest(
      requestWithCookie(
        `theme=dark; ${SESSION_COOKIE_NAME}=${tokenFrom(setCookie)}`,
      ),
    );

    expect(read).toEqual(session);
  });

  test("sets the recommended cookie attributes", async () => {
    const setCookie = await createSessionCookie(session);

    expect(setCookie.startsWith(`${SESSION_COOKIE_NAME}=`)).toBe(true);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/");
    expect(setCookie).toContain(`Max-Age=${SESSION_MAX_AGE_SECONDS}`);
    expect(SESSION_MAX_AGE_SECONDS).toBe(604800);
    expect(setCookie).not.toContain("Secure");
  });

  test("marks the cookie Secure in production", async () => {
    Object.assign(process.env, { NODE_ENV: "production" });
    expect(await createSessionCookie(session)).toContain("Secure");
  });

  test("puts the account id in `sub` and expires in 7 days", async () => {
    const token = await signSessionToken(session);
    const [, payload] = token.split(".");
    const claims = JSON.parse(
      Buffer.from(payload ?? "", "base64url").toString(),
    );

    expect(claims.sub).toBe("acc_ana");
    expect(claims.exp - claims.iat).toBe(SESSION_MAX_AGE_SECONDS);
  });

  test("returns null when there is no cookie", async () => {
    expect(await readSessionFromRequest(requestWithCookie())).toBeNull();
    expect(
      await readSessionFromRequest(requestWithCookie("theme=dark")),
    ).toBeNull();
  });

  test("returns null for a tampered token", async () => {
    const [header, , signature] = (await signSessionToken(session)).split(".");
    const forged = Buffer.from(
      JSON.stringify({ ...session, sub: "acc_someone_else" }),
    ).toString("base64url");

    expect(
      await verifySessionToken(`${header}.${forged}.${signature}`),
    ).toBeNull();
  });

  test("returns null for a token signed with another secret", async () => {
    const token = await new SignJWT({ ...session })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(session.accountId)
      .setExpirationTime("1h")
      .sign(
        new TextEncoder().encode("another-secret-with-32-characters-or-more"),
      );

    expect(await verifySessionToken(token)).toBeNull();
  });

  test("returns null for an expired token", async () => {
    const token = await new SignJWT({ ...session })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(session.accountId)
      .setIssuedAt(Math.floor(Date.now() / 1000) - 8 * 24 * 60 * 60)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(new TextEncoder().encode(SECRET));

    expect(await verifySessionToken(token)).toBeNull();
  });

  test("returns null for garbage and for an unsigned token", async () => {
    expect(await verifySessionToken("not-a-jwt")).toBeNull();
    const unsigned = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${Buffer.from(
      JSON.stringify({ sub: "acc_ana", ...session }),
    ).toString("base64url")}.`;
    expect(await verifySessionToken(unsigned)).toBeNull();
  });

  test("returns null when the payload lacks the session fields", async () => {
    const token = await new SignJWT({ firstName: "Ana" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("acc_ana")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(SECRET));

    expect(await verifySessionToken(token)).toBeNull();
  });

  test("fails with a clear error when SESSION_SECRET is missing", async () => {
    delete process.env.SESSION_SECRET;

    await expect(createSessionCookie(session)).rejects.toBeInstanceOf(
      SessionSecretError,
    );
    await expect(createSessionCookie(session)).rejects.toThrow(
      /SESSION_SECRET must be set to at least 32 characters/,
    );
  });

  test("fails with a clear error when SESSION_SECRET is too short", async () => {
    process.env.SESSION_SECRET = "short-secret";

    await expect(createSessionCookie(session)).rejects.toBeInstanceOf(
      SessionSecretError,
    );
    await expect(verifySessionToken("any.token.value")).rejects.toBeInstanceOf(
      SessionSecretError,
    );
  });

  test("reading without a cookie does not need the secret", async () => {
    delete process.env.SESSION_SECRET;
    expect(await readSessionFromRequest(requestWithCookie())).toBeNull();
  });

  test("getCurrentSession reads the session cookie", async () => {
    requestCookies.set(
      SESSION_COOKIE_NAME,
      tokenFrom(await createSessionCookie(session)),
    );
    expect(await getCurrentSession()).toEqual(session);
  });

  test("getCurrentSession returns null without a valid cookie", async () => {
    expect(await getCurrentSession()).toBeNull();
    requestCookies.set(SESSION_COOKIE_NAME, "tampered");
    expect(await getCurrentSession()).toBeNull();
  });
});
