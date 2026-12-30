/**
 * Prints what the loader actually found in data/companies.csv.
 * Run with: npm run validate:data
 * Reports real counts only; nothing here is estimated or hard-coded.
 */
import { readFileSync } from "node:fs";
import { loadCompanies } from "../src/data/loadCompanies";

const path = new URL("../data/companies.csv", import.meta.url);
const result = loadCompanies(readFileSync(path, "utf8"));

if (result.fatalError) {
  console.error("FATAL:", result.fatalError);
  process.exit(1);
}

const count = (values: Array<string | null>) => {
  const map = new Map<string, number>();
  for (const v of values) map.set(v ?? "(null)", (map.get(v ?? "(null)") ?? 0) + 1);
  return Object.fromEntries([...map.entries()].sort((a, b) => b[1] - a[1]));
};

const companies = result.companies;
const cinSet = new Set(companies.map((c) => c.companyNumber));
const dates = companies.map((c) => c.incorporated).sort();
const capitals = companies.map((c) => c.paidUpCapitalInr).sort((a, b) => a - b);

console.log("=== Dataset validation report ===");
console.log("Data rows read:          ", result.rowsRead);
console.log("Records loaded:          ", companies.length);
console.log("Rows rejected:           ", result.rowsRead - companies.length);
console.log("Issues reported:         ", result.issues.length);
if (result.issues.length > 0) console.log(result.issues);
console.log("Unique CINs:             ", cinSet.size);
console.log("Former name present:     ", companies.filter((c) => c.formerName !== null).length);
console.log("Former name null:        ", companies.filter((c) => c.formerName === null).length);
console.log("Status counts:           ", count(companies.map((c) => c.status)));
console.log("State counts:            ", count(companies.map((c) => c.state)));
console.log("Incorporated range:      ", dates[0], "to", dates[dates.length - 1]);
console.log("Paid-up capital range:   ", capitals[0], "to", capitals[capitals.length - 1], "INR");
