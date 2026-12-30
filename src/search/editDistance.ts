/**
 * Edit distance: the fewest single-character changes that turn one word into another.
 *
 * Counted operations:
 *   - insert a character      "quilon" -> "quillon" (add an "l")
 *   - delete a character      "kaverya" -> "kaveriya"
 *   - substitute a character  "harbourly" -> "harbourli"
 *   - swap two adjacent characters  "harbuorly" -> "harbourly"
 *
 * The swap rule is the "optimal string alignment" variant of Levenshtein distance.
 * Plain Levenshtein counts a swap as two changes, but swapped letters are one of the
 * most common typing mistakes, so counting them as one is more faithful to real input.
 */
export function editDistance(a: string, b: string): number {
  const n = a.length;
  const m = b.length;
  if (n === 0) return m;
  if (m === 0) return n;

  // table[i][j] = distance between the first i characters of a and the first j of b.
  const table: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const row: number[] = [];
    for (let j = 0; j <= m; j++) row.push(0);
    table.push(row);
  }
  for (let i = 0; i <= n; i++) table[i]![0] = i;
  for (let j = 0; j <= m; j++) table[0]![j] = j;

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        table[i - 1]![j]! + 1, // delete from a
        table[i]![j - 1]! + 1, // insert into a
        table[i - 1]![j - 1]! + cost, // substitute (or match when cost is 0)
      );
      // Adjacent swap: a[i-2..i-1] equals b[j-1..j-2] reversed.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, table[i - 2]![j - 2]! + 1);
      }
      table[i]![j] = best;
    }
  }
  return table[n]![m]!;
}

/** True when b is a with exactly one adjacent pair of characters swapped, e.g. "ouflo" vs "oufl". */
export function isAdjacentTransposition(a: string, b: string): boolean {
  if (a.length !== b.length || a === b) return false;
  const differing: number[] = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) differing.push(i);
  }
  if (differing.length !== 2) return false;
  const [first, second] = differing as [number, number];
  return second === first + 1 && a[first] === b[second] && a[second] === b[first];
}
