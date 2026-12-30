import { expandAbbreviations } from "./abbreviations";
import { normaliseText } from "./normalise";

/**
 * Step 3 of searching: split text into words (tokens).
 *
 * "Private" and "Limited" are legal suffixes. Every company has them, so they
 * cannot tell companies apart. They are still tokens (so an exact full-name match
 * can be detected), but they carry zero weight in scoring (see weights.ts).
 */
export const LEGAL_SUFFIXES: ReadonlySet<string> = new Set(["private", "limited"]);

/** Splits already-normalised text into words. */
export function splitWords(normalised: string): string[] {
  return normalised.split(" ").filter((word) => word.length > 0);
}

/** The full pipeline for turning raw text into search tokens: normalise, split, expand. */
export function toSearchTokens(text: string): string[] {
  return expandAbbreviations(splitWords(normaliseText(text)));
}

/** A canonical single string for a token list. Two names are "exactly equal" when their keys match. */
export function toSearchKey(tokens: readonly string[]): string {
  return tokens.join(" ");
}
