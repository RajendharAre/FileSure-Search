import { SEARCH_CONFIG } from "./config";
import { LEGAL_SUFFIXES } from "./tokenise";

/**
 * Step 4 of searching: how much each word counts.
 *
 *   - Legal suffixes ("private", "limited") weigh 0. They never help identify a company.
 *   - Common words weigh 0.3. "India" appears in about a third of names, so matching it
 *     says little. The 20% cut-off is in config.ts.
 *   - Everything else weighs 1. These are the distinctive words that identify a company.
 *   - Words not in the dataset weigh 1. A user typing an unknown word should not be
 *     penalised for it; it simply matches nothing.
 *   - If the index has fewer names than minCorpusForCommonWords, no word is treated as
 *     common, because the share measurement is meaningless on a tiny sample.
 *
 * "Common" is measured from the data itself, so it adapts to the dataset: each word
 * counts once per company name that contains it.
 */
export interface TokenWeights {
  weightOf(token: string): number;
}

export function buildTokenWeights(nameTokenLists: readonly (readonly string[])[]): TokenWeights {
  const companyCount = new Map<string, number>();
  for (const tokens of nameTokenLists) {
    for (const token of new Set(tokens)) {
      companyCount.set(token, (companyCount.get(token) ?? 0) + 1);
    }
  }
  const total = nameTokenLists.length;

  return {
    weightOf(token: string): number {
      if (LEGAL_SUFFIXES.has(token)) return 0;
      if (total < SEARCH_CONFIG.minCorpusForCommonWords) return SEARCH_CONFIG.rareWordWeight;
      const share = (companyCount.get(token) ?? 0) / total;
      if (share > SEARCH_CONFIG.commonWordShare) return SEARCH_CONFIG.commonWordWeight;
      return SEARCH_CONFIG.rareWordWeight;
    },
  };
}
