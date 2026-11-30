/** DiceBear HTTP API (current major version: 10.x). */
const DICEBEAR_BASE_URL = "https://api.dicebear.com/10.x";
const AVATAR_STYLE = "notionists-neutral";
/** Soft mint and amber tiles that sit well on the petrol/mint palette. */
const AVATAR_BACKGROUNDS = ["cdeee4", "b9e4d8", "e3ebe8", "f7e2b5"];

/**
 * Deterministic avatar for an account. The seed is the account id, never the
 * email or the name, so no personal data is sent to the external service.
 */
export function getAvatarUrl(accountId: string): string {
  // Built by hand: the API rejects list values whose commas are encoded as %2C,
  // which is what URLSearchParams would produce.
  const seed = encodeURIComponent(accountId);
  const backgrounds = AVATAR_BACKGROUNDS.join(",");
  return `${DICEBEAR_BASE_URL}/${AVATAR_STYLE}/svg?seed=${seed}&backgroundColor=${backgrounds}`;
}

/** "Ana Silva" -> "AS"; used as the avatar fallback. */
export function getInitials(firstName: string, lastName: string): string {
  const initials = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`;
  return initials.toUpperCase() || "?";
}

/** "Ana Silva"; "Pessoa usuária" when the name is missing. */
export function getDisplayName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`.trim() || "Pessoa usuária";
}
