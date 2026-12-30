import { describe, expect, it } from "vitest";
import { compareCandidates, type RankableCandidate } from "../../src/search/rank";
import type { PreparedQuery } from "../../src/search/query";
import { buildSearchIndex, type IndexedCompany } from "../../src/search/searchIndex";
import { search } from "../../src/search/search";
import type { Company } from "../../src/types/company";

/** Builds a small synthetic index so ranking rules can be tested in isolation. */
function company(overrides: Partial<Company> & Pick<Company, "name">): Company {
  return {
    companyNumber: "U00000XX2000PTC000001",
    formerName: null,
    state: "Delhi",
    incorporated: "2000-01-01",
    status: "Active",
    paidUpCapitalInr: 100000,
    ...overrides,
  };
}

function recordFor(companies: Company[], name: string): IndexedCompany {
  const r = buildSearchIndex(companies).records.find((x) => x.company.name === name);
  if (!r) throw new Error(`no record for ${name}`);
  return r;
}

describe("status is a tie-breaker, never a tier", () => {
  it("an exact name match that is Strike Off ranks above a typo-tolerant Active match", () => {
    const companies = [
      company({ name: "Zeta Foods Private Limited", status: "Strike Off", companyNumber: "U00001XX2000PTC000001" }),
      company({ name: "Zeta Food Private Limited", status: "Active", companyNumber: "U00002XX2000PTC000002" }),
    ];
    const result = search(buildSearchIndex(companies), "Zeta Foods Private Limited");
    expect(result.results.map((r) => r.company.name)).toEqual([
      "Zeta Foods Private Limited",
      "Zeta Food Private Limited",
    ]);
    expect(result.results[0]?.tier).toBe("CURRENT_EXACT");
    expect(result.results[1]?.tier).toBe("CURRENT_ALL_WORDS");
  });

  it("among equal matches, Active ranks before Strike Off", () => {
    const companies = [
      company({ name: "Omega Trading Private Limited", status: "Strike Off", companyNumber: "U00001XX2000PTC000001" }),
      company({ name: "Omega Trading Private Limited", status: "Active", companyNumber: "U00002XX2000PTC000002" }),
    ];
    const result = search(buildSearchIndex(companies), "Omega Trading Private Limited");
    expect(result.results.map((r) => r.company.status)).toEqual(["Active", "Strike Off"]);
  });
});

/** A query with no suffix words, so the suffix tie-breaker is neutral for these tests. */
const neutralQuery: PreparedQuery = { text: "x", tokens: [], key: "", cin: null };

describe("suffix type tie-breaker", () => {
  it("when the user types 'Limited', a Limited-only (PLC) company ranks above an equal Private Limited one", () => {
    const companies = [
      company({ name: "Omega Trading Private Limited", companyNumber: "U00001XX1990PTC000001", incorporated: "1990-01-01" }),
      company({ name: "Omega Trading Limited", companyNumber: "U00002XX2010PLC000002", incorporated: "2010-01-01" }),
    ];
    const result = search(buildSearchIndex(companies), "Omega Trading Limited");
    expect(result.results.map((r) => r.company.name)).toEqual([
      "Omega Trading Limited",
      "Omega Trading Private Limited",
    ]);
  });

  it("when the user types 'Private Limited', the private company ranks first", () => {
    const companies = [
      company({ name: "Omega Trading Limited", companyNumber: "U00002XX2010PLC000002", incorporated: "2010-01-01" }),
      company({ name: "Omega Trading Private Limited", companyNumber: "U00001XX1990PTC000001", incorporated: "1990-01-01" }),
    ];
    const result = search(buildSearchIndex(companies), "Omega Trading Private Limited");
    expect(result.results[0]?.company.name).toBe("Omega Trading Private Limited");
  });
});

describe("compareCandidates", () => {
  const base = company({ name: "Test Company Private Limited" });
  const rec = recordFor([base], base.name);
  const make = (tier: RankableCandidate["tier"], score = 1, unmatched = 0): RankableCandidate => ({
    tier,
    score,
    unmatchedRecordWords: unmatched,
    record: rec,
  });

  const cmp = (a: RankableCandidate, b: RankableCandidate) => compareCandidates(a, b, neutralQuery);

  it("orders by tier before score", () => {
    expect(cmp(make("CURRENT_EXACT", 1), make("FORMER_EXACT", 1))).toBeLessThan(0);
    expect(cmp(make("FORMER_EXACT", 1), make("CURRENT_ALL_WORDS", 1))).toBeLessThan(0);
  });

  it("orders partial matches last", () => {
    expect(cmp(make("PARTIAL", 0.9), make("FORMER_ALL_WORDS", 0.5))).toBeGreaterThan(0);
  });

  it("orders by higher score within a tier", () => {
    expect(cmp(make("CURRENT_ALL_WORDS", 0.95), make("CURRENT_ALL_WORDS", 0.85))).toBeLessThan(0);
  });

  it("orders fewer unmatched words first within equal scores", () => {
    expect(cmp(make("CURRENT_ALL_WORDS", 1, 0), make("CURRENT_ALL_WORDS", 1, 2))).toBeLessThan(0);
  });
});

describe("duplicate names", () => {
  it("returns every company sharing a name and state, with the shared-group size", () => {
    const companies = [
      company({ name: "Kappa Steels Private Limited", state: "Kerala", companyNumber: "U00001KL2000PTC000001", incorporated: "2000-01-01", status: "Active" }),
      company({ name: "Kappa Steels Private Limited", state: "Kerala", companyNumber: "U00002KL2010PTC000002", incorporated: "2010-01-01", status: "Strike Off" }),
      company({ name: "Kappa Steels Private Limited", state: "Goa", companyNumber: "U00003GA2005PTC000003", incorporated: "2005-01-01", status: "Active" }),
    ];
    const result = search(buildSearchIndex(companies), "Kappa Steels Private Limited");
    expect(result.results).toHaveLength(3);
    const kerala = result.results.filter((r) => r.company.state === "Kerala");
    expect(kerala.every((r) => r.sameNameAndStateCount === 2)).toBe(true);
    const goa = result.results.find((r) => r.company.state === "Goa");
    expect(goa?.sameNameAndStateCount).toBe(1);
  });
});
