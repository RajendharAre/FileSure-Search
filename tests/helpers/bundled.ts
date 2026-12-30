import { readFileSync } from "node:fs";
import { loadCompanies } from "../../src/data/loadCompanies";
import { buildSearchIndex } from "../../src/search/searchIndex";
import type { Company } from "../../src/types/company";

/** The real dataset, loaded exactly as the application loads it. */
const csv = readFileSync(new URL("../../data/companies.csv", import.meta.url), "utf8");
const loaded = loadCompanies(csv);

export const companies: Company[] = loaded.companies;
export const index = buildSearchIndex(companies);

export function findByCin(cin: string): Company {
  const found = companies.find((c) => c.companyNumber === cin);
  if (!found) throw new Error(`Test data missing CIN ${cin}`);
  return found;
}
