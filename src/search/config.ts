/**
 * Every tunable value used by the search engine lives here, with a reason next to it.
 * Changing a value here changes search behaviour, so each value should be justified
 * by the evaluation script (scripts/evaluate.ts), not by intuition alone.
 */
export const SEARCH_CONFIG = {
  /** Raw input longer than this is rejected before any processing (cheap guard). */
  maxRawInputLength: 500,
  /** Cleaned input longer than this is rejected. Company names in the data are at most 45 characters. */
  maxQueryLength: 100,
  /** More words than this is rejected. Protects against pathological input. */
  maxQueryWords: 12,
  /** Queries with fewer characters than this (after cleaning) are too short to search. */
  minQueryChars: 2,
  /** A query word must be at least this long before it may match as a prefix. */
  minPrefixLength: 3,
  /** A word appearing in more than this share of company names is "common" and counts less. */
  commonWordShare: 0.2,
  /**
   * The common-word rule only applies when there are at least this many company names.
   * With a tiny index (for example 3 companies) every word appears in a large share of
   * names, so the rule would wrongly mark every word as common and reject every query.
   */
  minCorpusForCommonWords: 50,
  /** Weight given to common words (see weights.ts). Rare words have weight 1. */
  commonWordWeight: 0.3,
  /** Weight of a word that counts as rare (distinctive). */
  rareWordWeight: 1,
  /** Partial matches need at least this share of the query's weight to be matched. */
  partialMinCoverage: 0.6,
  /** Partial matches need at least this many query words matched, so a single word never counts as partial. */
  partialMinMatchedWords: 2,
  /** A CIN prefix must be at least this long (of 21 characters) to count as a CIN search. */
  cinPrefixMinLength: 6,
  /** Score given to each kind of token match. Exact is 1; typos score less than prefix matches. */
  matchScores: {
    exact: 1,
    prefix: 0.9,
    fuzzyOneEdit: 0.7,
    fuzzyTwoEdits: 0.5,
  },
} as const;
