import { SEARCH_CONFIG } from "./config";
import { matchQueryToken, type TokenMatch } from "./tokenMatch";
import type { PreparedQuery } from "./query";
import type { IndexedCompany } from "./searchIndex";
import type { TokenWeights } from "./weights";
import type { MatchTier } from "./tiers";

/**
 * Step 9 of searching: score one company against one query.
 *
 * For a field (current name or former name) we work out:
 *   - which query words were found, and how (exact, prefix, or typo-tolerant);
 *   - coverage: the weighted share of the query that was found, from 0 to 1.
 *     Common words count less (weight 0.3), and typo matches count less than exact ones.
 *
 * Only words with weight above zero are considered. Legal suffixes are ignored
 * unless the whole query is an exact name match, which is handled separately.
 */
export interface FieldEvaluation {
  /** One entry per matched query word. */
  matches: TokenMatch[];
  /** Query words that count (weight above zero). */
  consideredCount: number;
  matchedCount: number;
  allMatched: boolean;
  coverage: number;
  /** True when at least one distinctive (rare) word was matched. */
  rareMatched: boolean;
  unmatchedQueryWords: string[];
}

export function evaluateField(
  query: PreparedQuery,
  fieldTokens: readonly string[],
  weights: TokenWeights,
): FieldEvaluation {
  const lastIndex = query.tokens.length - 1;
  const matches: TokenMatch[] = [];
  const unmatchedQueryWords: string[] = [];
  let consideredCount = 0;
  let matchedCount = 0;
  let totalWeight = 0;
  let scoreSum = 0;
  let rareMatched = false;

  query.tokens.forEach((token, index) => {
    const weight = weights.weightOf(token);
    if (weight <= 0) return; // legal suffixes do not take part in matching
    consideredCount++;
    totalWeight += weight;

    const match = matchQueryToken(token, fieldTokens, index === lastIndex);
    if (match === null) {
      unmatchedQueryWords.push(token);
      return;
    }
    matchedCount++;
    matches.push(match);
    scoreSum += weight * match.score;
    if (weight >= SEARCH_CONFIG.rareWordWeight) rareMatched = true;
  });

  return {
    matches,
    consideredCount,
    matchedCount,
    allMatched: consideredCount > 0 && matchedCount === consideredCount,
    coverage: totalWeight > 0 ? scoreSum / totalWeight : 0,
    rareMatched,
    unmatchedQueryWords,
  };
}

/** Number of distinctive company-name words that the query did not reach. Used as a tie-breaker. */
export function countUnmatchedRecordWords(
  fieldTokens: readonly string[],
  evaluation: FieldEvaluation,
  weights: TokenWeights,
): number {
  const used = new Set(evaluation.matches.map((m) => m.recordToken));
  return fieldTokens.filter((token) => weights.weightOf(token) > 0 && !used.has(token)).length;
}

export interface Candidate {
  record: IndexedCompany;
  tier: MatchTier;
  score: number;
  unmatchedRecordWords: number;
  matchedField: "cin" | "current" | "former";
  /** The evaluation of the field that produced the match (null for CIN matches). */
  evaluation: FieldEvaluation | null;
}

interface ScoringOptions {
  partialMinCoverage: number;
}

/**
 * Chooses the strongest tier for one company, following the priority order:
 * exact current name, exact former name, all words in current name,
 * all words in former name, then partial matches.
 */
export function scoreRecord(
  query: PreparedQuery,
  record: IndexedCompany,
  weights: TokenWeights,
  options: ScoringOptions,
): Candidate | null {
  const current = evaluateField(query, record.currentTokens, weights);
  const former = record.formerTokens === null ? null : evaluateField(query, record.formerTokens, weights);

  if (record.currentKey === query.key) {
    return { record, tier: "CURRENT_EXACT", score: 1, unmatchedRecordWords: 0, matchedField: "current", evaluation: current };
  }
  if (former !== null && record.formerKey === query.key) {
    return { record, tier: "FORMER_EXACT", score: 1, unmatchedRecordWords: 0, matchedField: "former", evaluation: former };
  }
  if (current.allMatched) {
    return {
      record,
      tier: "CURRENT_ALL_WORDS",
      score: current.coverage,
      unmatchedRecordWords: countUnmatchedRecordWords(record.currentTokens, current, weights),
      matchedField: "current",
      evaluation: current,
    };
  }
  if (former !== null && former.allMatched) {
    return {
      record,
      tier: "FORMER_ALL_WORDS",
      score: former.coverage,
      unmatchedRecordWords: countUnmatchedRecordWords(record.formerTokens ?? [], former, weights),
      matchedField: "former",
      evaluation: former,
    };
  }

  // Partial matches: enough words found, a distinctive word among them, and a
  // coverage above the threshold. The better of the two fields is used.
  const isPartial = (e: FieldEvaluation) =>
    e.matchedCount >= SEARCH_CONFIG.partialMinMatchedWords &&
    e.rareMatched &&
    e.coverage >= options.partialMinCoverage;

  const partialOptions: Array<{ evaluation: FieldEvaluation; field: "current" | "former"; tokens: readonly string[] }> = [];
  if (isPartial(current)) partialOptions.push({ evaluation: current, field: "current", tokens: record.currentTokens });
  if (former !== null && record.formerTokens !== null && isPartial(former)) {
    partialOptions.push({ evaluation: former, field: "former", tokens: record.formerTokens });
  }
  if (partialOptions.length === 0) return null;

  partialOptions.sort((a, b) => b.evaluation.coverage - a.evaluation.coverage);
  const best = partialOptions[0]!;
  return {
    record,
    tier: "PARTIAL",
    score: best.evaluation.coverage,
    unmatchedRecordWords: countUnmatchedRecordWords(best.tokens, best.evaluation, weights),
    matchedField: best.field,
    evaluation: best.evaluation,
  };
}
