import bcrypt from "bcryptjs";

/**
 * bcrypt cost factor (2^cost rounds). 12 is the default from the sign-up spec;
 * it may be tuned between 10 and 12 after measuring latency on Vercel.
 */
export const BCRYPT_COST = 12;

/** Hashes a password with bcrypt. The random salt is embedded in the returned hash. */
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

/** Compares a password against a stored bcrypt hash (constant-time). */
export function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}
