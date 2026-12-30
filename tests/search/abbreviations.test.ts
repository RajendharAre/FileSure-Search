import { describe, expect, it } from "vitest";
import { expandAbbreviations } from "../../src/search/abbreviations";
import { toSearchTokens } from "../../src/search/tokenise";

describe("expandAbbreviations", () => {
  it("expands Pvt and Ltd", () => {
    expect(expandAbbreviations(["aarohan", "steels", "pvt", "ltd"])).toEqual([
      "aarohan",
      "steels",
      "private",
      "limited",
    ]);
  });

  it("only expands whole words", () => {
    expect(expandAbbreviations(["pvtx", "ltdd", "ltd"])).toEqual(["pvtx", "ltdd", "limited"]);
  });

  it("leaves unknown words alone, including ones that look like object properties", () => {
    expect(expandAbbreviations(["constructor", "__proto__", "toString"])).toEqual([
      "constructor",
      "__proto__",
      "toString",
    ]);
  });
});

describe("toSearchTokens", () => {
  it("makes abbreviated and full names produce identical tokens", () => {
    expect(toSearchTokens("Aarohan Steels Pvt Ltd")).toEqual(toSearchTokens("Aarohan Steels Private Limited"));
  });

  it("ignores case and punctuation", () => {
    expect(toSearchTokens("AAROHAN, steels (pvt.) LTD")).toEqual(["aarohan", "steels", "private", "limited"]);
  });
});
