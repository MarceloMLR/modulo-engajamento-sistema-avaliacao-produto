import { createHash } from "node:crypto";

type FingerprintedFeedback = { id: string; score: number; comment: string };

/**
 * SHA-256 (hex) of the reviews a summary is generated from. It ignores the
 * order of the list and changes when a review is added, removed or edited,
 * which is how a stored summary is known to be out of date.
 */
export function fingerprintFeedbacks(
  feedbacks: FingerprintedFeedback[],
): string {
  const entries = feedbacks
    .map(({ id, score, comment }) => [id, score, comment] as const)
    // Code-unit order, not localeCompare: the hash must not depend on the locale.
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  return createHash("sha256").update(JSON.stringify(entries)).digest("hex");
}
