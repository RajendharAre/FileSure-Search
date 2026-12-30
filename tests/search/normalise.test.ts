import { describe, expect, it } from "vitest";
import { normaliseText } from "../../src/search/normalise";

describe("normaliseText", () => {
  it("lowercases", () => {
    expect(normaliseText("Aarohan STEELS")).toBe("aarohan steels");
  });

  it("turns punctuation into spaces and collapses them", () => {
    expect(normaliseText("Aarohan Steels, Pvt. Ltd.")).toBe("aarohan steels pvt ltd");
  });

  it("keeps words inside brackets", () => {
    expect(normaliseText("Girnar Infra (India) Limited")).toBe("girnar infra india limited");
  });

  it("removes accents", () => {
    expect(normaliseText("Café Sáhyadriya")).toBe("cafe sahyadriya");
  });

  it("trims and collapses whitespace", () => {
    expect(normaliseText("   Quillon    Agro  ")).toBe("quillon agro");
  });

  it("returns an empty string for symbols only", () => {
    expect(normaliseText("!!! ---")).toBe("");
  });

  it("keeps digits", () => {
    expect(normaliseText("U80190KA2024")).toBe("u80190ka2024");
  });
});
