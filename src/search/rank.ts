import type { PreparedQuery } from "./query";
import type { IndexedCompany } from "./searchIndex";
import { TIER_RANK, type MatchTier } from "./tiers";

/**
 * Step 10 of searching: put candidates in order.
 *
 * Sort keys, in order:
 *   1. tier            strongest tier first (see tiers.ts)
 *   2. score           higher coverage first
 *   3. extra words     fewer unmatched company-name words first ("Aarohan Steels" beats
 *                      "Aarohan Steels Foods" for the query "Aarohan Steels")
 *   3b. suffix type    when the user typed "Private" or "Limited", companies of that type
 *                      (Private = PTC, Limited only = PLC) come first. Legal suffixes carry
 *                      zero weight in matching, so this is only a tie-breaker.
 *   4. status          Active first. This is a tie-breaker only. An Active company never
 *                      moves above a stronger match.
 *   5. incorporated    older first, a fixed and documented order for otherwise identical results
 *   6. company number  a final fixed order, so the same query always gives the same list
 */
export interface RankableCandidate {
  tier: MatchTier;
  score: number;
  unmatchedRecordWords: number;
  record: IndexedCompany;
}

const SCORE_EPSILON = 1e-9;

/**
 * 1 when the company's type contradicts the suffix the user typed, otherwise 0.
 * A query with no suffix is neutral (0 for every company).
 */
export function suffixMismatch(query: PreparedQuery, record: IndexedCompany): number {
  const wantsPrivate = query.tokens.includes("private");
  const wantsPublic = !wantsPrivate && query.tokens.includes("limited");
  const isPrivate = record.currentTokens.includes("private");
  return (wantsPrivate && !isPrivate) || (wantsPublic && isPrivate) ? 1 : 0;
}

export function compareCandidates(
  a: RankableCandidate,
  b: RankableCandidate,
  query: PreparedQuery,
): number {
  const tierDiff = TIER_RANK[a.tier] - TIER_RANK[b.tier];
  if (tierDiff !== 0) return tierDiff;

  if (Math.abs(a.score - b.score) > SCORE_EPSILON) return b.score - a.score;

  if (a.unmatchedRecordWords !== b.unmatchedRecordWords) return a.unmatchedRecordWords - b.unmatchedRecordWords;

  const suffixDiff = suffixMismatch(query, a.record) - suffixMismatch(query, b.record);
  if (suffixDiff !== 0) return suffixDiff;

  const statusDiff = statusRank(a.record) - statusRank(b.record);
  if (statusDiff !== 0) return statusDiff;

  const ac = a.record.company.incorporated;
  const bc = b.record.company.incorporated;
  if (ac !== bc) return ac < bc ? -1 : 1;

  const an = a.record.company.companyNumber;
  const bn = b.record.company.companyNumber;
  return an < bn ? -1 : an > bn ? 1 : 0;
}

function statusRank(record: IndexedCompany): number {
  return record.company.status === "Active" ? 0 : 1;
}

export function sortCandidates<T extends RankableCandidate>(candidates: T[], query: PreparedQuery): T[] {
  return [...candidates].sort((a, b) => compareCandidates(a, b, query));
}
