import { describe, expect, it } from "vitest";
import { SEARCH_CONFIG } from "../../src/search/config";
import { buildTokenWeights } from "../../src/search/weights";
import { index } from "../helpers/bundled";

/** Builds a synthetic corpus of company-name token lists of the given size. */
function corpus(size: number, make: (i: number) => string[]): string[][] {
  return Array.from({ length: size }, (_, i) => make(i));
}

describe("token weights (synthetic, large enough to apply the common-word rule)", () => {
  // 60 names: "india" in 30 of them (50%, common); "aarohan" in 1 (rare); the rest are "steels".
  const names = corpus(60, (i) => {
    if (i === 0) return ["aarohan", "steels", "private", "limited"];
    if (i < 31) return ["india", "foods", "private", "limited"];
    return ["steels", "agro", "private", "limited"];
  });
  const weights = buildTokenWeights(names);

  it("gives legal suffixes zero weight", () => {
    expect(weights.weightOf("private")).toBe(0);
    expect(weights.weightOf("limited")).toBe(0);
  });

  it("gives common words a reduced weight", () => {
    expect(weights.weightOf("india")).toBe(SEARCH_CONFIG.commonWordWeight);
  });

  it("gives rare words full weight", () => {
    expect(weights.weightOf("aarohan")).toBe(1);
  });

  it("gives unknown words full weight, so a typed word is not penalised", () => {
    expect(weights.weightOf("zorbex")).toBe(1);
  });
});

describe("token weights (small corpus)", () => {
  it("does not treat any word as common when there are too few names to judge", () => {
    // Two names, both containing "steels": without the minimum corpus rule, "steels" would look common.
    const small = buildTokenWeights([
      ["steels", "private", "limited"],
      ["steels", "agro", "private", "limited"],
    ]);
    expect(small.weightOf("steels")).toBe(1);
  });
});

describe("token weights (real dataset)", () => {
  it("treats India as common in the real data", () => {
    // Measured earlier: "India" appears in 211 of 600 names (35%), above the 20% cut-off.
    expect(index.weights.weightOf("india")).toBe(SEARCH_CONFIG.commonWordWeight);
  });

  it("treats a distinctive company word as rare", () => {
    expect(index.weights.weightOf("aarohan")).toBe(1);
  });
});
