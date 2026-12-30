import { describe, expect, it } from "vitest";
import { formatDate, formatRupees } from "../../src/format";
import { companies } from "../helpers/bundled";

describe("display formatting across all 600 records", () => {
  it("formats every incorporation date as a readable date", () => {
    for (const c of companies) {
      expect(formatDate(c.incorporated), c.companyNumber).toMatch(/^\d{1,2} [A-Za-z]{3,4} \d{4}$/);
    }
  });

  it("formats every capital amount in Indian rupee style", () => {
    for (const c of companies) {
      expect(formatRupees(c.paidUpCapitalInr), c.companyNumber).toMatch(/^₹[\d,]+$/);
    }
  });

  it("uses Indian digit grouping", () => {
    expect(formatRupees(14200000)).toBe("₹1,42,00,000");
  });

  it("does not shift the date by timezone", () => {
    expect(formatDate("2023-07-22")).toBe("22 Jul 2023");
  });
});
