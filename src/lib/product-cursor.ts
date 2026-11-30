/**
 * Opaque keyset cursor for the product listing: base64url of `createdAt|id`.
 *
 * `createdAt` keeps the exact timestamp returned by the database (Postgres has
 * microsecond precision, JavaScript dates only milliseconds), so it is never
 * round-tripped through `Date`.
 */

export type ProductCursor = {
  createdAt: string;
  id: string;
};

/** ISO 8601 timestamp, as returned by Postgres/PostgREST or `toISOString()`. */
const TIMESTAMP_PATTERN =
  /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}(:?\d{2})?)$/;

/** nanoid alphabet (`A-Za-z0-9_-`). */
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

const SEPARATOR = "|";

export class InvalidProductCursorError extends Error {
  constructor() {
    super("Invalid product cursor");
    this.name = "InvalidProductCursorError";
  }
}

export function encodeProductCursor({ createdAt, id }: ProductCursor): string {
  return Buffer.from(`${createdAt}${SEPARATOR}${id}`, "utf8").toString(
    "base64url",
  );
}

/** Decodes a cursor. Throws `InvalidProductCursorError` when it is malformed. */
export function decodeProductCursor(cursor: string): ProductCursor {
  const decoded = Buffer.from(cursor, "base64url").toString("utf8");
  // Reject non-canonical input that Buffer would silently accept.
  if (Buffer.from(decoded, "utf8").toString("base64url") !== cursor) {
    throw new InvalidProductCursorError();
  }

  const parts = decoded.split(SEPARATOR);
  const [createdAt, id] = parts;
  if (
    parts.length !== 2 ||
    !createdAt ||
    !id ||
    !TIMESTAMP_PATTERN.test(createdAt) ||
    Number.isNaN(Date.parse(createdAt)) ||
    !ID_PATTERN.test(id)
  ) {
    throw new InvalidProductCursorError();
  }

  return { createdAt, id };
}

export function isValidProductCursor(cursor: string): boolean {
  try {
    decodeProductCursor(cursor);
    return true;
  } catch {
    return false;
  }
}
