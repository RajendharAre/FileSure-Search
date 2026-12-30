import { SEARCH_CONFIG } from "./config";
import { editDistance, isAdjacentTransposition } from "./editDistance";

/**
 * Step 5 of searching: match ONE query word against the words of one company name.
 *
 * Tried in this order, and the first that works is used:
 *   1. exact      the same word
 *   2. prefix     the query word starts a name word (only for the last query word,
 *                 because users type left to right and the last word may be unfinished)
 *   3. fuzzy      a name word within a small number of edits (typo tolerance)
 *
 * Fuzzy matching is limited by word length. Short words change meaning with one letter
 * ("ram" vs "ran"), so words of 1 to 3 characters must match exactly. Words containing
 * digits are never fuzzy-matched, because "2024" and "2025" are different years, not typos.
 */
export type TokenMatchKind = "exact" | "prefix" | "fuzzy";

export interface TokenMatch {
  queryToken: string;
  recordToken: string;
  kind: TokenMatchKind;
  /** Number of edits. 0 for exact and prefix matches. */
  distance: number;
  /** Quality of the match, from 0 to 1. Used in coverage scoring. */
  score: number;
  /** True when the match is a swap of two adjacent letters. Used only for explanations. */
  transposed: boolean;
}

/** Edits allowed for a query word of this length. */
export function maxEditsFor(length: number): number {
  if (length <= 3) return 0;
  if (length <= 7) return 1;
  return 2;
}

const HAS_DIGIT = /\d/;

export function matchQueryToken(
  queryToken: string,
  recordTokens: readonly string[],
  isLastQueryToken: boolean,
): TokenMatch | null {
  const scores = SEARCH_CONFIG.matchScores;

  if (recordTokens.includes(queryToken)) {
    return { queryToken, recordToken: queryToken, kind: "exact", distance: 0, score: scores.exact, transposed: false };
  }

  if (isLastQueryToken && queryToken.length >= SEARCH_CONFIG.minPrefixLength) {
    const prefixHit = recordTokens.find((token) => token.startsWith(queryToken));
    if (prefixHit !== undefined) {
      return { queryToken, recordToken: prefixHit, kind: "prefix", distance: 0, score: scores.prefix, transposed: false };
    }
  }

  if (HAS_DIGIT.test(queryToken)) return null;
  const budget = maxEditsFor(queryToken.length);
  if (budget === 0) return null;

  let best: { token: string; distance: number } | null = null;
  for (const recordToken of recordTokens) {
    if (HAS_DIGIT.test(recordToken)) continue;
    // Quick rejection: words whose lengths differ by more than the budget cannot be close enough.
    if (Math.abs(recordToken.length - queryToken.length) > budget) continue;
    const distance = editDistance(queryToken, recordToken);
    if (distance > 0 && distance <= budget && (best === null || distance < best.distance)) {
      best = { token: recordToken, distance };
    }
  }
  if (best === null) return null;

  return {
    queryToken,
    recordToken: best.token,
    kind: "fuzzy",
    distance: best.distance,
    score: best.distance === 1 ? scores.fuzzyOneEdit : scores.fuzzyTwoEdits,
    transposed: isAdjacentTransposition(queryToken, best.token),
  };
}
