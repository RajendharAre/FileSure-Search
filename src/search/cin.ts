import { SEARCH_CONFIG } from "./config";

/**
 * CIN detection: is the user typing a company identification number?
 *
 * A full CIN has 21 characters: L or U, 5 digits, 2 letters, 4 digits, 3 letters, 6 digits.
 * A CIN prefix (for example "U63241") is accepted once it reaches a minimum length, so
 * short digit strings are not mistaken for identifiers.
 *
 * Spaces and hyphens are removed and letters are uppercased, so
 * "u80190 ka2024-ptc165760" is recognised.
 */
const FULL_CIN = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const CIN_START = /^[LU]\d{5}[A-Z0-9]*$/;
const CIN_MAX_LENGTH = 21;

export interface CinQuery {
  kind: "full" | "prefix";
  value: string;
}

export function detectCinQuery(text: string): CinQuery | null {
  const value = text.toUpperCase().replace(/[\s-]/g, "");
  if (FULL_CIN.test(value)) return { kind: "full", value };
  if (
    value.length >= SEARCH_CONFIG.cinPrefixMinLength &&
    value.length <= CIN_MAX_LENGTH &&
    CIN_START.test(value)
  ) {
    return { kind: "prefix", value };
  }
  return null;
}

/** Compares a stored company number with a CIN query. Stored numbers are uppercase in the data. */
export function cinMatches(query: CinQuery, companyNumber: string): boolean {
  const stored = companyNumber.toUpperCase();
  return query.kind === "full" ? stored === query.value : stored.startsWith(query.value);
}
