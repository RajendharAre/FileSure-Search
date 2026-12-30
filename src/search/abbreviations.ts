/**
 * Step 2 of searching: expand known abbreviations, one whole word at a time.
 *
 * The dataset's current names never contain "Pvt" or "Ltd", but its former names
 * and users' queries often do. Expanding them makes "Pvt Ltd" and
 * "Private Limited" compare as equal.
 *
 * Only whole words are expanded. "pvtx" is left alone. A Map is used instead of a
 * plain object so that words such as "constructor" cannot match inherited properties.
 */
const ABBREVIATIONS: ReadonlyMap<string, string> = new Map([
  ["pvt", "private"],
  ["ltd", "limited"],
]);

export function expandAbbreviations(tokens: readonly string[]): string[] {
  return tokens.map((token) => ABBREVIATIONS.get(token) ?? token);
}
