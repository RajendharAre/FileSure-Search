import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadCompanies } from "../../src/data/loadCompanies";
import { validateRow } from "../../src/data/validateRow";

const csv = readFileSync(new URL("../../data/companies.csv", import.meta.url), "utf8");

describe("bundled dataset", () => {
  const result = loadCompanies(csv);

  it("has no fatal error and every row loads", () => {
    expect(result.fatalError).toBeNull();
    expect(result.rowsRead).toBe(600);
    expect(result.companies).toHaveLength(600);
    expect(result.issues).toEqual([]);
  });

  it("has unique company numbers", () => {
    const unique = new Set(result.companies.map((c) => c.companyNumber));
    expect(unique.size).toBe(600);
  });

  it("keeps original name text unchanged", () => {
    // Display values must not be normalised: this one has no abbreviation to expand,
    // and the stored name must match the CSV exactly.
    const first = result.companies[0];
    expect(first?.name).toBe("Chandika Textiles Private Limited");
    expect(first?.companyNumber).toBe("U63241UP2023PTC100000");
  });

  it("converts blank former names to null and keeps filled ones", () => {
    const withFormer = result.companies.filter((c) => c.formerName !== null);
    const withoutFormer = result.companies.filter((c) => c.formerName === null);
    expect(withFormer).toHaveLength(90);
    expect(withoutFormer).toHaveLength(510);
    expect(withFormer.every((c) => c.formerName !== "")).toBe(true);
  });

  it("parses paid-up capital as a number", () => {
    expect(typeof result.companies[0]?.paidUpCapitalInr).toBe("number");
    expect(result.companies[0]?.paidUpCapitalInr).toBe(14200000);
  });
});

describe("validateRow", () => {
  const good = {
    company_number: "U63241UP2023PTC100000",
    name: "Chandika Textiles Private Limited",
    old_name: "",
    state: "Uttar Pradesh",
    incorporated: "2023-07-22",
    status: "Strike Off",
    paid_up_capital_inr: "14200000",
  };

  it("accepts a valid row", () => {
    expect(validateRow(good, 2).ok).toBe(true);
  });

  it("rejects a malformed CIN", () => {
    const r = validateRow({ ...good, company_number: "X123" }, 5);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues[0]).toMatchObject({ line: 5, field: "company_number" });
  });

  it("rejects an impossible date such as 2023-02-30", () => {
    const r = validateRow({ ...good, incorporated: "2023-02-30" }, 3);
    expect(r.ok).toBe(false);
  });

  it("rejects an unknown status", () => {
    const r = validateRow({ ...good, status: "Dissolved" }, 3);
    expect(r.ok).toBe(false);
  });

  it("rejects a capital value with decimals or commas", () => {
    expect(validateRow({ ...good, paid_up_capital_inr: "1,42,00,000" }, 3).ok).toBe(false);
    expect(validateRow({ ...good, paid_up_capital_inr: "14200.5" }, 3).ok).toBe(false);
  });

  it("reports a missing required column as fatal", () => {
    const bad = "company_number,name,state\nU63241UP2023PTC100000,Test,Delhi\n";
    const r = loadCompanies(bad);
    expect(r.fatalError).toContain("old_name");
    expect(r.companies).toHaveLength(0);
  });
});
