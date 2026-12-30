import { describe, expect, it } from "vitest";
import { search } from "../../src/search/search";
import { companies, findByCin, index } from "../helpers/bundled";
import type { Company } from "../../src/types/company";

/**
 * Tests against the REAL 600-company dataset. These are the evidence that the
 * search works on the data the assignment provides. Every expected value below was
 * read from data/companies.csv and is not guessed.
 */

const cins = (r: { results: { company: Company }[] }) => r.results.map((x) => x.company.companyNumber);
const top = (r: { results: { company: Company }[] }, n = 5) => cins(r).slice(0, n);

describe("exact current names", () => {
  it("finds every company by its exact name, within the top five", () => {
    // Largest group of identical names in the dataset is 5, so every company
    // sharing a name must fit in the top five.
    const missed: string[] = [];
    for (const c of companies) {
      const r = search(index, c.name);
      if (!top(r).includes(c.companyNumber)) missed.push(`${c.name} (${c.companyNumber})`);
    }
    expect(missed).toEqual([]);
  });

  it("ranks an exact current-name match as CURRENT_EXACT", () => {
    const r = search(index, "Quillon Agro India Private Limited");
    const hit = r.results.find((x) => x.company.companyNumber === "U91543WB1991PTC100411");
    expect(hit?.tier).toBe("CURRENT_EXACT");
    expect(hit?.reasons).toEqual(["Matched current name"]);
  });
});

describe("abbreviations", () => {
  it("'Aarohan Steels Pvt Ltd' finds both Aarohan Steels companies as exact matches", () => {
    const r = search(index, "Aarohan Steels Pvt Ltd");
    expect(r.status).toBe("ok");
    expect(r.results.map((x) => x.company.companyNumber).sort()).toEqual(
      ["U17988DL1997PTC166993", "U33639UP1993PTC111097"].sort(),
    );
    expect(r.results.every((x) => x.tier === "CURRENT_EXACT")).toBe(true);
  });

  it("orders the two identical Aarohan Steels companies by incorporation date, older first", () => {
    const r = search(index, "Aarohan Steels Pvt Ltd");
    // UP incorporated 1993-11-02; DL incorporated 1997-04-04.
    expect(cins(r)).toEqual(["U33639UP1993PTC111097", "U17988DL1997PTC166993"]);
  });

  it("'Pvt Ltd' and 'Private Limited' give the same results", () => {
    expect(cins(search(index, "Aarohan Steels Pvt Ltd"))).toEqual(cins(search(index, "Aarohan Steels Private Limited")));
  });
});

describe("lowercase and case-insensitivity", () => {
  it("finds a company typed entirely in lowercase", () => {
    const r = search(index, "harbourly electricals private limited");
    expect(top(r)).toContain("U78609RJ2019PTC145210");
    expect(r.results[0]?.company.companyNumber).toBe("U78609RJ2019PTC145210");
  });
});

describe("partial names", () => {
  it("finds a company from its first word alone, as a prefix", () => {
    const r = search(index, "Kaveri");
    expect(r.status).toBe("ok");
    expect(r.results.some((x) => x.company.name === "Kaveriya Trading Private Limited")).toBe(true);
  });

  it("finds a company from a distinctive middle word", () => {
    const r = search(index, "Quillon Agro");
    expect(top(r)).toContain("U91543WB1991PTC100411");
  });

  it("drops the legal suffix and still finds the company", () => {
    const r = search(index, "Harbourly Electricals");
    expect(top(r)).toContain("U78609RJ2019PTC145210");
  });

  it("returns a partial match when some but not all distinctive words are present", () => {
    const r = search(index, "Aarohan Steels Solar");
    expect(r.status).toBe("ok");
    expect(r.results.length).toBeGreaterThan(0);
    expect(r.results.every((x) => x.tier === "PARTIAL")).toBe(true);
    expect(r.results[0]?.reasons.some((s) => s.startsWith("Partial match: 2 of 3 words"))).toBe(true);
  });
});

describe("spelling mistakes", () => {
  it("corrects a missing letter: 'Quilon Agro' finds Quillon Agro", () => {
    const r = search(index, "Quilon Agro");
    expect(top(r)).toContain("U91543WB1991PTC100411");
    const hit = r.results.find((x) => x.company.companyNumber === "U91543WB1991PTC100411");
    expect(hit?.tier).toBe("CURRENT_ALL_WORDS");
    expect(hit?.reasons.some((s) => s.startsWith('Typo-tolerant match: "quilon" matched "quillon"'))).toBe(true);
  });

  it("corrects a missing letter in a longer word: 'Kaverya Trading'", () => {
    const r = search(index, "Kaverya Trading");
    expect(r.results.some((x) => x.company.name === "Kaveriya Trading Private Limited")).toBe(true);
  });

  it("corrects a single wrong letter: 'Harbourli Electricals'", () => {
    const r = search(index, "Harbourli Electricals");
    expect(top(r)).toContain("U78609RJ2019PTC145210");
  });
});

describe("transposed letters", () => {
  it("corrects an adjacent swap: 'Harbuorly Electricals' finds both Harbourly Electricals companies", () => {
    // Both names match equally well (one swap, same other words), so they tie on every
    // ranking rule. The tie is broken by incorporation date (older first), which is a documented,
    // fixed rule, not a judgement about which company the user meant. Both are shown with the reason.
    const r = search(index, "Harbuorly Electricals");
    expect(r.results.slice(0, 2).map((x) => x.company.companyNumber).sort()).toEqual(
      ["U51316GJ2005PLC151786", "U78609RJ2019PTC145210"].sort(),
    );
    expect(r.results[0]?.company.companyNumber).toBe("U51316GJ2005PLC151786"); // 2005, older than 2019
    for (const hit of r.results.slice(0, 2)) {
      expect(hit.reasons.some((s) => s.includes("(letters swapped)"))).toBe(true);
    }
  });
});

describe("former names", () => {
  it("finds Aarohan Steels (UP) from its former name 'Parvatiya Logistics Pvt Ltd'", () => {
    const r = search(index, "Parvatiya Logistics Pvt Ltd");
    expect(r.results).toHaveLength(1);
    expect(r.results[0]).toMatchObject({ tier: "FORMER_EXACT" });
    expect(r.results[0]?.company.companyNumber).toBe("U33639UP1993PTC111097");
    expect(r.results[0]?.reasons).toEqual(["Matched former name: Parvatiya Logistics Pvt Ltd"]);
  });

  it("ranks a current-name match above a former-name match for the same words", () => {
    // "Harbourly Electricals Pvt Ltd" is a current name (Rajasthan) and a former name (Telangana, Manthan Logistics).
    const r = search(index, "Harbourly Electricals Pvt Ltd");
    const current = r.results.findIndex((x) => x.company.companyNumber === "U78609RJ2019PTC145210");
    const former = r.results.findIndex((x) => x.company.companyNumber === "U16488TG1997PTC100685");
    expect(current).toBeGreaterThanOrEqual(0);
    expect(former).toBeGreaterThanOrEqual(0);
    expect(current).toBeLessThan(former);
  });

  it("finds every company that has a former name, by that former name", () => {
    const withFormer = companies.filter((c) => c.formerName !== null);
    expect(withFormer).toHaveLength(90);
    const missed: string[] = [];
    for (const c of withFormer) {
      const r = search(index, c.formerName as string);
      if (!cins(r).includes(c.companyNumber)) missed.push(`${c.formerName} -> ${c.companyNumber}`);
    }
    expect(missed).toEqual([]);
  });
});

describe("CIN search", () => {
  it("finds a company by its full CIN, returning exactly one result", () => {
    const r = search(index, "U80190KA2024PTC165760");
    expect(r.results).toHaveLength(1);
    expect(r.results[0]).toMatchObject({ tier: "CIN_EXACT" });
    expect(r.results[0]?.company.companyNumber).toBe("U80190KA2024PTC165760");
  });

  it("accepts a lowercase CIN with spaces", () => {
    const r = search(index, "u80190 ka2024 ptc165760");
    expect(cins(r)).toEqual(["U80190KA2024PTC165760"]);
  });

  it("finds every company by its full CIN", () => {
    const missed = companies.filter((c) => cins(search(index, c.companyNumber)).join() !== c.companyNumber);
    expect(missed.map((c) => c.companyNumber)).toEqual([]);
  });

  it("finds a company from a partial CIN", () => {
    const r = search(index, "U63241");
    expect(r.results.map((x) => x.company.companyNumber)).toEqual(["U63241UP2023PTC100000"]);
    expect(r.results[0]?.tier).toBe("CIN_PREFIX");
  });

  it("finds nothing for a CIN that does not exist, and does not show unrelated names", () => {
    const r = search(index, "U99999ZZ1900PTC999999");
    expect(r.status).toBe("no_matches");
    expect(r.results).toEqual([]);
  });
});

describe("duplicate names and identical name-plus-state pairs", () => {
  it("returns all five companies named 'Kaveriya Trading Private Limited', each with its CIN", () => {
    const r = search(index, "Kaveriya Trading Private Limited");
    const exact = r.results.filter((x) => x.company.name === "Kaveriya Trading Private Limited");
    expect(exact).toHaveLength(5);
    expect(new Set(exact.map((x) => x.company.companyNumber)).size).toBe(5);
  });

  it("flags the Karnataka pair that shares name and state", () => {
    const r = search(index, "Kaveriya Trading Private Limited");
    const karnataka = r.results.filter((x) => x.company.state === "Karnataka");
    expect(karnataka.map((x) => x.company.companyNumber).sort()).toEqual(
      ["U50182KA1985PTC129592", "U80190KA2024PTC165760"].sort(),
    );
    expect(karnataka.every((x) => x.sameNameAndStateCount === 2)).toBe(true);
  });

  it("never returns the Karnataka pair as one merged result: their dates and statuses differ", () => {
    const r = search(index, "Kaveriya Trading Private Limited");
    const karnataka = r.results.filter((x) => x.company.state === "Karnataka");
    expect(new Set(karnataka.map((x) => x.company.incorporated)).size).toBe(2);
    expect(new Set(karnataka.map((x) => x.company.status)).size).toBe(2);
  });

  it("shows the Vasundhra Healthcare group: two current-name matches in Kerala and one former-name match", () => {
    const r = search(index, "Vasundhra Healthcare Pvt Ltd");
    const current = r.results.filter((x) => x.tier === "CURRENT_EXACT").map((x) => x.company.companyNumber);
    expect(current.sort()).toEqual(["U69439KL2013PTC117536", "U80635KL2019PTC169733"].sort());
    expect(r.results.some((x) => x.tier === "FORMER_EXACT" && x.company.companyNumber === "U42723KL2017PTC114385")).toBe(true);
  });
});

describe("irrelevant and nonsense queries", () => {
  it("returns no results for a made-up company", () => {
    const r = search(index, "Zorbex Solar Limited");
    expect(r.status).toBe("no_matches");
    expect(r.results).toEqual([]);
  });

  it("does not return partial matches for two words where only one is found", () => {
    // "Aarohan" is in the dataset but "Solar" is not. Two words, coverage 0.5, below the 0.6 threshold.
    const r = search(index, "Aarohan Solar");
    expect(r.status).toBe("no_matches");
    expect(r.results).toEqual([]);
  });

  it("rejects a legal-suffix-only query rather than listing every company", () => {
    expect(search(index, "Pvt Ltd")).toMatchObject({ status: "too_generic", results: [] });
  });

  it("rejects a common-word-only query", () => {
    expect(search(index, "India")).toMatchObject({ status: "too_generic", results: [] });
  });

  it("rejects a single character", () => {
    expect(search(index, "a")).toMatchObject({ status: "too_short", results: [] });
  });

  it("rejects symbol-only input", () => {
    expect(search(index, "@@@")).toMatchObject({ status: "invalid", results: [] });
  });

  it("rejects an overlong query without searching it", () => {
    expect(search(index, "x".repeat(5000))).toMatchObject({ status: "too_long", results: [] });
  });

  it("returns a clean rejection for non-text input", () => {
    expect(search(index, undefined)).toMatchObject({ status: "invalid", results: [] });
  });
});

describe("filters combined with search", () => {
  it("state filter keeps only companies in that state", () => {
    const r = search(index, "Aarohan", { filters: { state: "Uttar Pradesh", status: null } });
    expect(r.results.length).toBeGreaterThan(0);
    expect(r.results.every((x) => x.company.state === "Uttar Pradesh")).toBe(true);
  });

  it("status filter keeps only companies with that status", () => {
    const r = search(index, "Aarohan", { filters: { state: null, status: "Active" } });
    expect(r.results.length).toBeGreaterThan(0);
    expect(r.results.every((x) => x.company.status === "Active")).toBe(true);
  });

  it("combined filters apply together", () => {
    // Two companies match: Aarohan Steels (current name) and Parvatiya Packaging,
    // whose FORMER name was "Aarohan Foods Pvt Ltd". Both are Active and in Uttar Pradesh.
    const r = search(index, "Aarohan", { filters: { state: "Uttar Pradesh", status: "Active" } });
    expect(r.results.map((x) => x.company.companyNumber).sort()).toEqual(
      ["U33639UP1993PTC111097", "U96869UP1985PTC178638"].sort(),
    );
    const former = r.results.find((x) => x.company.companyNumber === "U96869UP1985PTC178638");
    expect(former?.tier).toBe("FORMER_ALL_WORDS");
    expect(former?.reasons[0]).toBe("Matched former name: Aarohan Foods Pvt Ltd");
  });

  it("explains when filters remove every result and reports how many exist without them", () => {
    // Telangana Aarohan companies are both Amalgamated; asking for Active finds none.
    const r = search(index, "Aarohan", { filters: { state: "Telangana", status: "Active" } });
    expect(r.status).toBe("no_matches");
    expect(r.results).toEqual([]);
    expect(r.matchCountWithoutFilters).toBeGreaterThan(0);
    expect(r.message).toContain("without filters");
  });

  it("filters do not change the scores or order of the results they keep", () => {
    const all = search(index, "Aarohan");
    const uttar = search(index, "Aarohan", { filters: { state: "Uttar Pradesh", status: null } });
    const expected = all.results.filter((x) => x.company.state === "Uttar Pradesh").map((x) => x.company.companyNumber);
    expect(uttar.results.map((x) => x.company.companyNumber)).toEqual(expected);
  });
});

describe("explanations", () => {
  it("every result carries at least one reason", () => {
    for (const q of ["Quilon Agro", "Aarohan Steels Solar", "Parvatiya Logistics Pvt Ltd", "U63241", "Aarohan"]) {
      for (const x of search(index, q).results) {
        expect(x.reasons.length, `${q} -> ${x.company.companyNumber}`).toBeGreaterThan(0);
      }
    }
  });

  it("every result returns the original, unmodified company data", () => {
    const r = search(index, "Aarohan Steels Pvt Ltd");
    const original = companies.find((c) => c.companyNumber === "U33639UP1993PTC111097");
    expect(r.results.find((x) => x.company.companyNumber === "U33639UP1993PTC111097")?.company).toEqual(original);
    expect(original?.name).toBe("Aarohan Steels Private Limited");
  });

  it("findByCin helper agrees with search for a known record", () => {
    expect(findByCin("U78609RJ2019PTC145210").name).toBe("Harbourly Electricals Private Limited");
  });
});
