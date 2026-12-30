import { describe, expect, it } from "vitest";
import { editDistance, isAdjacentTransposition } from "../../src/search/editDistance";

describe("editDistance", () => {
  it("is zero for identical words", () => {
    expect(editDistance("quillon", "quillon")).toBe(0);
  });

  it("counts a single insertion as one edit", () => {
    expect(editDistance("quilon", "quillon")).toBe(1);
  });

  it("counts a single deletion as one edit", () => {
    expect(editDistance("kaverya", "kaveriya")).toBe(1);
  });

  it("counts a single substitution as one edit", () => {
    expect(editDistance("harbourli", "harbourly")).toBe(1);
  });

  it("counts an adjacent swap as one edit, not two", () => {
    expect(editDistance("teh", "the")).toBe(1);
    expect(editDistance("harbuorly", "harbourly")).toBe(1);
  });

  it("gives the standard answer for a classic example", () => {
    expect(editDistance("kitten", "sitting")).toBe(3);
  });

  it("handles empty strings", () => {
    expect(editDistance("", "")).toBe(0);
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("abc", "")).toBe(3);
  });
});

describe("isAdjacentTransposition", () => {
  it("detects a swap of neighbouring letters", () => {
    expect(isAdjacentTransposition("harbuorly", "harbourly")).toBe(true);
  });

  it("rejects a plain substitution", () => {
    expect(isAdjacentTransposition("harbourli", "harbourly")).toBe(false);
  });

  it("rejects identical words", () => {
    expect(isAdjacentTransposition("agro", "agro")).toBe(false);
  });

  it("rejects swaps of non-adjacent letters", () => {
    expect(isAdjacentTransposition("abcd", "dbca")).toBe(false);
  });
});
