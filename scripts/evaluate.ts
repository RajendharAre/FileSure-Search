/**
 * Search-quality evaluation over the real 600-company dataset.
 *
 * What it does:
 *   1. Builds query variants from every company record (exact name, lowercase,
 *      abbreviated, suffix dropped, typos, swapped letters, former names, CINs).
 *      The correct answer is known for each, because it is the record it came from.
 *   2. Builds negative queries that should return nothing (invented companies,
 *      nonsense, generic words, malformed input).
 *   3. Runs the REAL search() function on each query and records what happened.
 *   4. Reports, per query type: count, recall@5, MRR (mean reciprocal rank),
 *      and the failing cases. Nothing is rounded to look better and no target is
 *      enforced here; the numbers are whatever the code produces.
 *   5. Sweeps the partial-match threshold and reports the trade-off between
 *      finding partial matches and returning false positives.
 *
 * Run with: npm run evaluate
 * Output: printed report, plus reports/evaluation.json
 *
 * Limitation: the query variants reflect our assumptions about how people make
 * mistakes. The numbers measure the engine against those assumptions, not against
 * real user traffic.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadCompanies } from "../src/data/loadCompanies";
import { buildSearchIndex } from "../src/search/searchIndex";
import { search, type SearchResponse } from "../src/search/search";
import { SEARCH_CONFIG } from "../src/search/config";
import { toSearchKey, toSearchTokens } from "../src/search/tokenise";
import type { Company } from "../src/types/company";

const csv = readFileSync(new URL("../data/companies.csv", import.meta.url), "utf8");
const loaded = loadCompanies(csv);
if (loaded.fatalError) throw new Error(loaded.fatalError);
const companies: Company[] = loaded.companies;
const index = buildSearchIndex(companies);

const TOP_K = 5;

interface PositiveCase {
  type: string;
  query: string;
  targetCin: string;
  /** Some cases (typos on very short names, etc.) cannot be built; those are skipped and counted. */
}

interface NegativeCase {
  type: string;
  query: string;
}

const LEGAL = /^(private|limited|pvt|ltd)$/i;
const LETTERS_ONLY = /^[A-Za-z]+$/;

/** Words of the name that are real words (no punctuation) and not legal suffixes. */
function plainWords(name: string): string[] {
  return name.split(/\s+/).filter((w) => LETTERS_ONLY.test(w) && !LEGAL.test(w));
}

function firstLongWord(name: string): string | null {
  return plainWords(name).find((w) => w.length >= 5) ?? null;
}

function replaceWord(name: string, oldWord: string, newWord: string): string {
  return name.replace(new RegExp(`\\b${oldWord}\\b`), newWord);
}

// ---------- Positive queries: built from every record ----------
const positives: PositiveCase[] = [];
const skipped: Record<string, number> = {};
const skip = (type: string) => (skipped[type] = (skipped[type] ?? 0) + 1);

for (const c of companies) {
  const name = c.name;
  const add = (type: string, query: string | null) => {
    if (query === null || query.trim() === "") return skip(type);
    positives.push({ type, query, targetCin: c.companyNumber });
  };

  add("exact_current_name", name);
  add("lowercase", name.toLowerCase());

  const abbreviated = name.replace(/ Private Limited$/, " Pvt Ltd").replace(/ Limited$/, " Ltd");
  add("abbreviated_suffix", abbreviated === name ? null : abbreviated);

  const suffixDropped = name.replace(/ Private Limited$/, "").replace(/ Limited$/, "");
  add("suffix_dropped", suffixDropped === name ? null : suffixDropped);

  const word = firstLongWord(name);
  if (word === null) {
    skip("typo_substitution");
    skip("typo_deletion");
    skip("transposition");
  } else {
    const pos = Math.floor(word.length / 2);
    const substitute = word[pos] === "x" ? "z" : "x";
    add("typo_substitution", replaceWord(name, word, word.slice(0, pos) + substitute + word.slice(pos + 1)));
    add("typo_deletion", replaceWord(name, word, word.slice(0, pos) + word.slice(pos + 1)));
    const swapAt = Math.floor(word.length / 2) - 1;
    const swapped = word[swapAt] !== word[swapAt + 1]
      ? word.slice(0, swapAt) + word[swapAt + 1] + word[swapAt] + word.slice(swapAt + 2)
      : null;
    add("transposition", swapped === null ? null : replaceWord(name, word, swapped));
  }

  if (c.formerName !== null) add("former_name", c.formerName);

  positives.push({ type: "full_cin", query: c.companyNumber, targetCin: c.companyNumber });
  positives.push({ type: "partial_cin_8", query: c.companyNumber.slice(0, 8), targetCin: c.companyNumber });

  // Partial name: two real words from the name plus a word the company does not have.
  const twoWords = plainWords(name).slice(0, 2);
  if (twoWords.length === 2) {
    positives.push({ type: "partial_name_plus_unknown_word", query: `${twoWords.join(" ")} Zorbex`, targetCin: c.companyNumber });
  } else {
    skip("partial_name_plus_unknown_word");
  }
}

// ---------- Negative queries: should return nothing ----------
const inventedNames = [
  "Zorbex Solar Limited",
  "Quantum Mango Foods Private Limited",
  "Velora Quantum Technologies Limited",
  "Nimbus Harbor Logistics Private Limited",
  "Crimson Falcon Textiles Private Limited",
  "Solara Biotech Limited",
  "Pinnacle Orbit Pharma Private Limited",
  "Azure Lantern Mining Limited",
];
const nonsense = ["qwrtzp", "xyzzy plugh", "kkkkkkkk", "12345 67890", "zzzz yyyy xxxx", "lorem ipsum dolor"];
const generic = ["India", "Pvt Ltd", "Private Limited", "Limited", "Pvt", "Ltd"];
const crossPartial = ["Aarohan Solar", "Quillon Solar Limited", "Kaveriya Solar Foods", "Harbourly Solar Limited", "Udayan Mango Limited"];
const malformed = ["", "   ", "!!!", "a", "x", "<script>alert(1)</script>", "'; DROP TABLE companies;--", "x".repeat(600)];

const negatives: NegativeCase[] = [
  ...inventedNames.map((q) => ({ type: "invented_company", query: q })),
  ...nonsense.map((q) => ({ type: "nonsense", query: q })),
  ...generic.map((q) => ({ type: "generic_only", query: q })),
  ...crossPartial.map((q) => ({ type: "cross_partial", query: q })),
  ...malformed.map((q) => ({ type: "malformed", query: q })),
];

// Guard: a negative that is in fact a real company name would invalidate the test.
const datasetKeys = new Set(companies.map((c) => toSearchKey(toSearchTokens(c.name))));
const invalidNegatives = negatives.filter((n) => datasetKeys.has(toSearchKey(toSearchTokens(n.query))));
if (invalidNegatives.length > 0) {
  console.warn("Excluded negatives that are real company names:", invalidNegatives.map((n) => n.query));
}
const validNegatives = negatives.filter((n) => !invalidNegatives.includes(n));

// ---------- Metrics ----------
interface TypeStats {
  type: string;
  n: number;
  recallAt5: number;
  mrr: number;
  noResults: number;
  misses: { query: string; targetCin: string; ranks: string }[];
}

function rankOf(response: SearchResponse, cin: string): number | null {
  const i = response.results.findIndex((r) => r.company.companyNumber === cin);
  return i === -1 ? null : i + 1;
}

function evaluatePositives(cases: PositiveCase[], options: { partialMinCoverage?: number } = {}): TypeStats[] {
  const byType = new Map<string, PositiveCase[]>();
  for (const c of cases) byType.set(c.type, [...(byType.get(c.type) ?? []), c]);

  return [...byType.entries()].map(([type, group]) => {
    let hitsAt5 = 0;
    let reciprocal = 0;
    let noResults = 0;
    const misses: TypeStats["misses"] = [];
    for (const c of group) {
      const response = search(index, c.query, { partialMinCoverage: options.partialMinCoverage });
      const rank = rankOf(response, c.targetCin);
      if (response.results.length === 0) noResults++;
      if (rank !== null) reciprocal += 1 / rank;
      if (rank !== null && rank <= TOP_K) hitsAt5++;
      else misses.push({ query: c.query, targetCin: c.targetCin, ranks: rank === null ? "not returned" : `rank ${rank}` });
    }
    return {
      type,
      n: group.length,
      recallAt5: hitsAt5 / group.length,
      mrr: reciprocal / group.length,
      noResults,
      misses,
    };
  });
}

interface NegativeStats {
  type: string;
  n: number;
  falsePositives: number;
  examples: string[];
}

function evaluateNegatives(cases: NegativeCase[], options: { partialMinCoverage?: number } = {}): NegativeStats[] {
  const byType = new Map<string, NegativeCase[]>();
  for (const c of cases) byType.set(c.type, [...(byType.get(c.type) ?? []), c]);
  return [...byType.entries()].map(([type, group]) => {
    const examples: string[] = [];
    let falsePositives = 0;
    for (const c of group) {
      const response = search(index, c.query, { partialMinCoverage: options.partialMinCoverage });
      if (response.results.length > 0) {
        falsePositives++;
        if (examples.length < 5) {
          examples.push(`"${c.query}" -> ${response.results.length} result(s), first: ${response.results[0]?.company.name}`);
        }
      }
    }
    return { type, n: group.length, falsePositives, examples };
  });
}

// ---------- Run ----------
const positiveStats = evaluatePositives(positives);
const negativeStats = evaluateNegatives(validNegatives);

// Threshold sweep for partial matching. Partial-name queries are the ones the threshold controls.
const partialCases = positives.filter((p) => p.type === "partial_name_plus_unknown_word");
// Partial-name queries have three words and two are matched, so their coverage is exactly
// 2/3 (about 0.6667). Values just above 2/3 (such as 0.67) would exclude them all, so the
// sweep uses 0.66 (includes them) and 0.7 (excludes them) to show that boundary clearly.
const sweepValues = [0.5, 0.6, 0.66, 0.7, 0.8];
const sweep = sweepValues.map((value) => {
  const partialRecall = evaluatePositives(partialCases, { partialMinCoverage: value })[0];
  const fp = evaluateNegatives(validNegatives, { partialMinCoverage: value });
  const totalFalsePositives = fp.reduce((sum, s) => sum + s.falsePositives, 0);
  return {
    partialMinCoverage: value,
    partialRecallAt5: partialRecall?.recallAt5 ?? 0,
    partialMrr: partialRecall?.mrr ?? 0,
    negativeFalsePositives: totalFalsePositives,
    negativeN: validNegatives.length,
    isDefault: value === SEARCH_CONFIG.partialMinCoverage,
  };
});

// ---------- Report ----------
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const f3 = (x: number) => x.toFixed(3);

console.log("=== Search evaluation (real dataset, real search() function) ===");
console.log(`Companies indexed: ${companies.length}`);
console.log(`Positive queries:  ${positives.length}   (skipped, not buildable: ${JSON.stringify(skipped)})`);
console.log(`Negative queries:  ${validNegatives.length}   (excluded as real names: ${invalidNegatives.length})`);
console.log(`Config: partialMinCoverage=${SEARCH_CONFIG.partialMinCoverage}, minCorpusForCommonWords=${SEARCH_CONFIG.minCorpusForCommonWords}`);

console.log("\n--- Positive queries: the correct company should be found ---");
console.log("type                              n     recall@5   MRR     no results");
for (const s of positiveStats) {
  console.log(`${s.type.padEnd(33)} ${String(s.n).padStart(5)}   ${pct(s.recallAt5).padStart(8)}   ${f3(s.mrr)}   ${s.noResults}`);
}

const totalPositive = positiveStats.reduce((s, t) => s + t.n, 0);
const totalHits = positiveStats.reduce((s, t) => s + Math.round(t.recallAt5 * t.n), 0);
console.log(`\nOverall recall@5 across all positive queries: ${totalHits} of ${totalPositive} (${pct(totalHits / totalPositive)})`);

console.log("\n--- Negative queries: nothing should be returned ---");
console.log("type                 n    false positives");
for (const s of negativeStats) {
  console.log(`${s.type.padEnd(20)} ${String(s.n).padStart(3)}    ${s.falsePositives}`);
  for (const e of s.examples) console.log(`      ${e}`);
}

console.log("\n--- Partial-match threshold sweep (chosen value marked *) ---");
console.log("partialMinCoverage   partial recall@5   partial MRR   false positives on negatives");
for (const row of sweep) {
  console.log(
    `${String(row.partialMinCoverage).padEnd(20)} ${pct(row.partialRecallAt5).padStart(16)}   ${f3(row.partialMrr)}        ${row.negativeFalsePositives} of ${row.negativeN}${row.isDefault ? "  *" : ""}`,
  );
}

console.log("\n--- Failed positive cases (first 8 per type) ---");
for (const s of positiveStats) {
  if (s.misses.length === 0) continue;
  console.log(`${s.type}: ${s.misses.length} miss(es)`);
  for (const m of s.misses.slice(0, 8)) console.log(`   "${m.query}" -> ${m.targetCin} (${m.ranks})`);
}

mkdirSync(new URL("../reports/", import.meta.url), { recursive: true });
writeFileSync(
  new URL("../reports/evaluation.json", import.meta.url),
  JSON.stringify(
    {
      generatedFrom: "data/companies.csv",
      companies: companies.length,
      config: SEARCH_CONFIG,
      positive: positiveStats.map(({ misses, ...rest }) => ({ ...rest, missCount: misses.length })),
      negative: negativeStats,
      partialThresholdSweep: sweep,
      positiveMisses: positiveStats.flatMap((s) => s.misses.map((m) => ({ type: s.type, ...m }))),
    },
    null,
    2,
  ),
);
console.log("\nWrote reports/evaluation.json");
