import { describe, expect, it } from "vitest";
import { matchQueryToken, maxEditsFor } from "../../src/search/tokenMatch";

const names = ["aarohan", "steels", "private", "limited", "quillon", "trading", "2024"];

describe("maxEditsFor", () => {
  it("allows no edits for words up to 3 characters", () => {
    expect(maxEditsFor(3)).toBe(0);
  });
  it("allows one edit for words of 4 to 7 characters", () => {
    expect(maxEditsFor(4)).toBe(1);
    expect(maxEditsFor(7)).toBe(1);
  });
  it("allows two edits for words of 8 characters or more", () => {
    expect(maxEditsFor(8)).toBe(2);
  });
});

describe("matchQueryToken", () => {
  it("finds an exact match", () => {
    const m = matchQueryToken("steels", names, false);
    expect(m).toMatchObject({ kind: "exact", score: 1, distance: 0 });
  });

  it("finds a prefix match only for the last query word", () => {
    expect(matchQueryToken("aaro", names, true)).toMatchObject({ kind: "prefix", recordToken: "aarohan" });
    expect(matchQueryToken("aaro", names, false)).toBeNull();
  });

  it("does not use prefix matching for very short words", () => {
    expect(matchQueryToken("ao", names, true)).toBeNull();
  });

  it("finds a typo with one insertion", () => {
    expect(matchQueryToken("quilon", names, false)).toMatchObject({
      kind: "fuzzy",
      recordToken: "quillon",
      distance: 1,
      score: 0.7,
    });
  });

  it("finds a typo with an adjacent swap and flags it as a transposition", () => {
    const m = matchQueryToken("steesl", names, false);
    expect(m).toMatchObject({ kind: "fuzzy", recordToken: "steels", distance: 1, transposed: true });
  });

  it("does not fuzzy-match short words", () => {
    // Words of 3 characters or fewer must match exactly, so "sta" does not match "ste".
    expect(matchQueryToken("ste", ["ste", "steel"], false)).toMatchObject({ kind: "exact" });
    expect(matchQueryToken("sta", ["ste"], false)).toBeNull();
  });

  it("never fuzzy-matches words containing digits", () => {
    expect(matchQueryToken("2025", names, false)).toBeNull();
  });

  it("returns null when nothing is close enough", () => {
    expect(matchQueryToken("zorbex", names, false)).toBeNull();
  });
});
