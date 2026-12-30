import { SEARCH_CONFIG } from "./config";
import { detectCinQuery, type CinQuery } from "./cin";
import { toSearchKey, toSearchTokens } from "./tokenise";
import type { TokenWeights } from "./weights";

/**
 * Step 6 of searching: clean and check the user's query before any matching happens.
 *
 * Invalid or unsafe input is rejected here with a clear reason, so the matcher never
 * receives something it cannot handle. Non-string input (which can happen when the
 * function is called from code rather than a text box) is rejected as invalid.
 */
export type QueryRejectionStatus = "empty" | "invalid" | "too_long" | "too_short" | "too_generic";

export interface QueryRejection {
  status: QueryRejectionStatus;
  message: string;
}

export interface PreparedQuery {
  /** The cleaned query as the user typed it, used for display. */
  text: string;
  /** Normalised, abbreviation-expanded words. */
  tokens: string[];
  /** The tokens joined into one string, for exact comparison with names. */
  key: string;
  /** Set when the query looks like a CIN. The CIN is matched first; name matching is the fallback. */
  cin: CinQuery | null;
}

export const REJECTION_MESSAGES: Record<QueryRejectionStatus, string> = {
  empty: "Type a company name, former name or CIN to search.",
  invalid: "Use letters or numbers. Symbols on their own cannot be searched.",
  too_long: `Searches are limited to ${SEARCH_CONFIG.maxQueryLength} characters. Shorten your search.`,
  too_short: `Type at least ${SEARCH_CONFIG.minQueryChars} characters.`,
  too_generic:
    "That matches too many companies. Add a more specific word, such as part of the company name.",
};

const TOO_MANY_WORDS = `Use at most ${SEARCH_CONFIG.maxQueryWords} words.`;

function reject(status: QueryRejectionStatus, message?: string): QueryRejection {
  return { status, message: message ?? REJECTION_MESSAGES[status] };
}

export function prepareQuery(raw: unknown, weights: TokenWeights): PreparedQuery | QueryRejection {
  if (typeof raw !== "string") return reject("invalid");
  if (raw.length > SEARCH_CONFIG.maxRawInputLength) return reject("too_long");

  // Control and invisible format characters (for example, zero-width spaces pasted from a web page) become spaces.
  const text = raw.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim();
  if (text === "") return reject("empty");
  if (text.length > SEARCH_CONFIG.maxQueryLength) return reject("too_long");

  const cin = detectCinQuery(text);
  const tokens = toSearchTokens(text);
  const key = toSearchKey(tokens);

  // A CIN-shaped query is searched as a CIN first, so it skips the name checks below.
  if (cin) return { text, tokens, key, cin };

  if (tokens.length === 0) return reject("invalid");
  if (tokens.length > SEARCH_CONFIG.maxQueryWords) return reject("too_long", TOO_MANY_WORDS);
  if (key.length < SEARCH_CONFIG.minQueryChars) return reject("too_short");
  if (!tokens.some((token) => weights.weightOf(token) >= SEARCH_CONFIG.rareWordWeight)) {
    return reject("too_generic");
  }

  return { text, tokens, key, cin: null };
}

export function isRejection(value: PreparedQuery | QueryRejection): value is QueryRejection {
  return "status" in value;
}
