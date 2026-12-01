/** DiceBear HTTP API (major version 10). The style is part of the visual identity. */
const DICEBEAR_BASE_URL =
  "https://api.dicebear.com/10.x/notionists-neutral/svg";

/** Mint and teal tints from the brand palette, picked per seed by DiceBear. */
const AVATAR_BACKGROUNDS = ["7fe3c8", "b5ecdc", "9fd8cf", "cfe9e2"];

/**
 * Avatar for an account, the same in the header and in the review list. The
 * seed is the account id, never the email or the name, so no personal data is
 * sent to the external service and the avatar stays stable.
 */
export function getAvatarUrl(accountId: string): string {
  // Built by hand: DiceBear rejects (400) list values with URL-encoded commas,
  // which is what URLSearchParams would produce.
  const seed = encodeURIComponent(accountId);
  return `${DICEBEAR_BASE_URL}?seed=${seed}&backgroundColor=${AVATAR_BACKGROUNDS.join(",")}`;
}

/** Initials shown while the avatar loads or when it fails ("Ana Silva" -> "AS"). */
export function getInitials(firstName: string, lastName: string): string {
  const initial = (name: string) =>
    name.trim().charAt(0).toLocaleUpperCase("pt-BR");
  return `${initial(firstName)}${initial(lastName)}` || "?";
}

/** "Ana Silva"; "Pessoa usuária" when the name is missing. */
export function getDisplayName(firstName: string, lastName: string): string {
  return `${firstName.trim()} ${lastName.trim()}`.trim() || "Pessoa usuária";
}
