import type { Company } from "../types/company";
import { cinMatches } from "./cin";
import { SEARCH_CONFIG } from "./config";
import { explainCandidate } from "./explain";
import { hasActiveFilters, matchesFilters, NO_FILTERS, type SearchFilters } from "./filter";
import { isRejection, prepareQuery, type QueryRejectionStatus } from "./query";
import { sortCandidates } from "./rank";
import { scoreRecord, type Candidate } from "./scoring";
import type { SearchIndex } from "./searchIndex";
import { TIER_LABEL, type MatchTier } from "./tiers";

/**
 * The public entry point of the search engine.
 *
 * Pipeline: prepare query -> CIN check -> score every company -> apply filters ->
 * rank -> explain. The UI calls `search` and renders what it returns; it does no
 * matching itself.
 */
export type SearchStatus = "ok" | "no_matches" | QueryRejectionStatus;

export interface SearchOptions {
  filters?: SearchFilters;
  /** Overrides the configured partial-match threshold. Used by the evaluation script to test values. */
  partialMinCoverage?: number;
}

export interface SearchResult {
  /** The ORIGINAL company record, exactly as stored. */
  company: Company;
  tier: MatchTier;
  tierLabel: string;
  score: number;
  /** Plain-language reasons this company was returned. */
  reasons: string[];
  /** Number of companies with this exact name and state. Above 1 means the result needs the CIN to identify. */
  sameNameAndStateCount: number;
}

export interface SearchResponse {
  status: SearchStatus;
  message: string;
  results: SearchResult[];
  /** When filters removed every result, how many matches exist without the filters. Otherwise null. */
  matchCountWithoutFilters: number | null;
}

export function search(index: SearchIndex, raw: unknown, options: SearchOptions = {}): SearchResponse {
  const filters = options.filters ?? NO_FILTERS;
  const partialMinCoverage = options.partialMinCoverage ?? SEARCH_CONFIG.partialMinCoverage;

  const prepared = prepareQuery(raw, index.weights);
  if (isRejection(prepared)) {
    return { status: prepared.status, message: prepared.message, results: [], matchCountWithoutFilters: null };
  }

  // Step A: a CIN-shaped query is matched as an identifier. Only when no company has
  // that CIN do we fall back to name matching (so "U12345 Infra" can still find a name).
  let candidates: Candidate[] = [];
  if (prepared.cin !== null) {
    const cin = prepared.cin;
    candidates = index.records
      .filter((record) => cinMatches(cin, record.cin))
      .map((record) => ({
        record,
        tier: cin.kind === "full" ? ("CIN_EXACT" as const) : ("CIN_PREFIX" as const),
        score: 1,
        unmatchedRecordWords: 0,
        matchedField: "cin" as const,
        evaluation: null,
      }));
  }

  // Step B: name matching, when there was no CIN match.
  if (candidates.length === 0) {
    candidates = index.records
      .map((record) => scoreRecord(prepared, record, index.weights, { partialMinCoverage }))
      .filter((c): c is Candidate => c !== null);
  }

  // Step C: filters remove candidates; they never change scores.
  const visible = candidates.filter((c) => matchesFilters(c.record.company, filters));
  const results = sortCandidates(visible, prepared).map((candidate) => ({
    company: candidate.record.company,
    tier: candidate.tier,
    tierLabel: TIER_LABEL[candidate.tier],
    score: candidate.score,
    reasons: explainCandidate(candidate, prepared),
    sameNameAndStateCount: candidate.record.sameNameAndStateCount,
  }));

  if (results.length > 0) {
    return { status: "ok", message: "", results, matchCountWithoutFilters: null };
  }

  if (hasActiveFilters(filters) && candidates.length > 0) {
    return {
      status: "no_matches",
      message: `No companies match these filters. ${candidates.length} ${candidates.length === 1 ? "company matches" : "companies match"} the search without filters.`,
      results: [],
      matchCountWithoutFilters: candidates.length,
    };
  }

  return {
    status: "no_matches",
    message: `No companies match "${prepared.text}". Check the spelling, try the former name, or search by CIN.`,
    results: [],
    matchCountWithoutFilters: null,
  };
}

