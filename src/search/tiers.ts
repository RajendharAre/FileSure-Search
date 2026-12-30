/**
 * Match tiers, from strongest to weakest. A company is placed in the strongest tier
 * it qualifies for. Within a tier, ordering uses the score, then the tie-breakers in rank.ts.
 *
 *   CIN_EXACT          the full CIN was typed
 *   CIN_PREFIX         the start of a CIN was typed (at least the minimum length)
 *   CURRENT_EXACT      the query equals the current name (after normalisation)
 *   FORMER_EXACT       the query equals a former name (after normalisation)
 *   CURRENT_ALL_WORDS  every distinctive query word is found in the current name,
 *                      possibly by prefix or typo-tolerant matching
 *   FORMER_ALL_WORDS   the same, against a former name
 *   PARTIAL            some words are found, above the validated coverage threshold
 *
 * Status (Active, Strike Off, ...) is never a tier. It only breaks ties.
 */
export const MATCH_TIERS = [
  "CIN_EXACT",
  "CIN_PREFIX",
  "CURRENT_EXACT",
  "FORMER_EXACT",
  "CURRENT_ALL_WORDS",
  "FORMER_ALL_WORDS",
  "PARTIAL",
] as const;

export type MatchTier = (typeof MATCH_TIERS)[number];

export const TIER_RANK: Readonly<Record<MatchTier, number>> = {
  CIN_EXACT: 0,
  CIN_PREFIX: 1,
  CURRENT_EXACT: 2,
  FORMER_EXACT: 3,
  CURRENT_ALL_WORDS: 4,
  FORMER_ALL_WORDS: 5,
  PARTIAL: 6,
};

export const TIER_LABEL: Readonly<Record<MatchTier, string>> = {
  CIN_EXACT: "Exact CIN match",
  CIN_PREFIX: "CIN prefix match",
  CURRENT_EXACT: "Exact current name match",
  FORMER_EXACT: "Exact former name match",
  CURRENT_ALL_WORDS: "Current name match",
  FORMER_ALL_WORDS: "Former name match",
  PARTIAL: "Partial match",
};
