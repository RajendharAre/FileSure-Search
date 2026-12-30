import { describe, expect, it } from "vitest";
import { isRejection, prepareQuery } from "../../src/search/query";
import { index } from "../helpers/bundled";

const prep = (raw: unknown) => prepareQuery(raw, index.weights);

describe("prepareQuery: rejections", () => {
  it("rejects empty and whitespace-only input", () => {
    expect(prep("")).toMatchObject({ status: "empty" });
    expect(prep("   \t  ")).toMatchObject({ status: "empty" });
  });

  it("rejects non-text input safely", () => {
    expect(prep(null)).toMatchObject({ status: "invalid" });
    expect(prep(12345)).toMatchObject({ status: "invalid" });
    expect(prep({ query: "x" })).toMatchObject({ status: "invalid" });
  });

  it("rejects symbols with no letters or numbers", () => {
    expect(prep("!!! ???")).toMatchObject({ status: "invalid" });
  });

  it("rejects a single character", () => {
    expect(prep("a")).toMatchObject({ status: "too_short" });
  });

  it("rejects queries that are only legal suffixes", () => {
    expect(prep("Pvt Ltd")).toMatchObject({ status: "too_generic" });
    expect(prep("Private Limited")).toMatchObject({ status: "too_generic" });
  });

  it("rejects queries that are only a common word", () => {
    expect(prep("India")).toMatchObject({ status: "too_generic" });
  });

  it("rejects overly long input without processing it", () => {
    expect(prep("a".repeat(600))).toMatchObject({ status: "too_long" });
  });

  it("rejects input over the cleaned length limit", () => {
    expect(prep("Aarohan ".repeat(20))).toMatchObject({ status: "too_long" });
  });

  it("rejects queries with too many words", () => {
    // 13 short words: under the character limit, but over the word limit of 12.
    const many = Array.from({ length: 13 }, (_, i) => `w${i}`).join(" ");
    expect(many.length).toBeLessThanOrEqual(100);
    expect(prep(many)).toMatchObject({ status: "too_long", message: expect.stringContaining("words") });
  });
});

describe("prepareQuery: accepted input", () => {
  it("accepts a normal name and expands abbreviations", () => {
    const q = prep("Aarohan Steels Pvt Ltd");
    expect(isRejection(q)).toBe(false);
    if (!isRejection(q)) {
      expect(q.key).toBe("aarohan steels private limited");
      expect(q.cin).toBeNull();
    }
  });

  it("removes control and invisible characters, such as a zero-width space pasted from a web page", () => {
    const q = prep("Aarohan\u200BSteels");
    expect(isRejection(q)).toBe(false);
    if (!isRejection(q)) expect(q.key).toBe("aarohan steels");
  });

  it("recognises a CIN and still prepares name tokens as a fallback", () => {
    const q = prep("U80190KA2024PTC165760");
    expect(isRejection(q)).toBe(false);
    if (!isRejection(q)) expect(q.cin?.kind).toBe("full");
  });

  it("does not reject a CIN-shaped string for being generic", () => {
    const q = prep("U63241");
    expect(isRejection(q)).toBe(false);
  });
});
