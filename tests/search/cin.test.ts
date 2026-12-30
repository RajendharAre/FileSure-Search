import { describe, expect, it } from "vitest";
import { cinMatches, detectCinQuery } from "../../src/search/cin";

describe("detectCinQuery", () => {
  it("recognises a full CIN", () => {
    expect(detectCinQuery("U80190KA2024PTC165760")).toEqual({ kind: "full", value: "U80190KA2024PTC165760" });
  });

  it("accepts lowercase, spaces and hyphens in a full CIN", () => {
    expect(detectCinQuery("u80190 ka2024-ptc165760")).toEqual({ kind: "full", value: "U80190KA2024PTC165760" });
  });

  it("recognises a CIN prefix of at least the minimum length", () => {
    expect(detectCinQuery("U63241")).toEqual({ kind: "prefix", value: "U63241" });
  });

  it("does not treat a short string as a CIN", () => {
    expect(detectCinQuery("U6324")).toBeNull();
    expect(detectCinQuery("U1")).toBeNull();
  });

  it("does not treat a company name as a CIN", () => {
    expect(detectCinQuery("Aarohan Steels")).toBeNull();
    expect(detectCinQuery("Udayan Healthcare")).toBeNull();
  });
});

describe("cinMatches", () => {
  it("matches a full CIN exactly", () => {
    const q = { kind: "full" as const, value: "U63241UP2023PTC100000" };
    expect(cinMatches(q, "U63241UP2023PTC100000")).toBe(true);
    expect(cinMatches(q, "U63241UP2023PTC100001")).toBe(false);
  });

  it("matches a prefix against the start only", () => {
    const q = { kind: "prefix" as const, value: "U63241" };
    expect(cinMatches(q, "U63241UP2023PTC100000")).toBe(true);
    expect(cinMatches(q, "U63242UP2023PTC100000")).toBe(false);
  });
});
