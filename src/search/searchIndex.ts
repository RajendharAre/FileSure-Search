import type { Company } from "../types/company";
import { toSearchKey, toSearchTokens } from "./tokenise";
import { buildTokenWeights, type TokenWeights } from "./weights";

/**
 * Step 8 of searching: prepare every company once, before any query arrives.
 *
 * Each record keeps a reference to the ORIGINAL Company object, which is what the
 * UI displays. The normalised tokens sit alongside it and are used only for matching.
 */
export interface IndexedCompany {
  company: Company;
  cin: string;
  currentTokens: string[];
  currentKey: string;
  formerTokens: string[] | null;
  formerKey: string | null;
  /** How many companies share this exact name AND state, including this one. Shown as a warning. */
  sameNameAndStateCount: number;
}

export interface SearchIndex {
  records: IndexedCompany[];
  weights: TokenWeights;
}

export function buildSearchIndex(companies: readonly Company[]): SearchIndex {
  const groupSizes = new Map<string, number>();
  const groupKey = (c: Company) => `${c.name}\u0000${c.state}`;
  for (const company of companies) {
    groupSizes.set(groupKey(company), (groupSizes.get(groupKey(company)) ?? 0) + 1);
  }

  const records: IndexedCompany[] = companies.map((company) => {
    const currentTokens = toSearchTokens(company.name);
    const formerTokens = company.formerName === null ? null : toSearchTokens(company.formerName);
    return {
      company,
      cin: company.companyNumber.toUpperCase(),
      currentTokens,
      currentKey: toSearchKey(currentTokens),
      formerTokens,
      formerKey: formerTokens === null ? null : toSearchKey(formerTokens),
      sameNameAndStateCount: groupSizes.get(groupKey(company)) ?? 1,
    };
  });

  const weights = buildTokenWeights(records.map((r) => r.currentTokens));
  return { records, weights };
}
