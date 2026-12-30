/**
 * Step 1 of searching: make text comparable.
 *
 * Applied to both the user's query and to company names, so that differences in
 * case, accents, and punctuation do not affect matching. Only the search path uses
 * this output. The stored company data is never changed.
 *
 * Examples:
 *   "Aarohan Steels, Pvt. Ltd."  ->  "aarohan steels pvt ltd"
 *   "Girnar Infra (India) Limited" -> "girnar infra india limited"
 *   "Café Foods"                 -> "cafe foods"
 */
export function normaliseText(input: string): string {
  return input
    .normalize("NFKD") // split accented letters into base letter + accent mark
    .replace(/\p{M}+/gu, "") // remove the accent marks
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ") // punctuation and symbols become spaces
    .trim();
}
