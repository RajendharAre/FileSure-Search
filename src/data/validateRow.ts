import {
  COMPANY_STATUSES,
  type Company,
  type CompanyStatus,
  type RowIssue,
} from "../types/company";

/** Raw row as PapaParse returns it: every value is a string because we never auto-convert types. */
export type RawRow = Record<string, string>;

// CIN: L or U, 5 digits, 2 letters (state), 4 digits (year), 3 letters (type), 6 digits (serial).
const CIN_PATTERN = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INTEGER_PATTERN = /^\d+$/;

function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  // Date rolls over invalid days (e.g. 2023-02-30), so check the parts round-trip.
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}

function isCompanyStatus(value: string): value is CompanyStatus {
  return (COMPANY_STATUSES as readonly string[]).includes(value);
}

/**
 * Checks one raw row and converts it to a Company.
 * Returns the Company when the row is valid, or the list of issues when it is not.
 * Nothing is silently fixed: a bad row is reported, not repaired.
 */
export function validateRow(
  raw: RawRow,
  line: number,
): { ok: true; company: Company } | { ok: false; issues: RowIssue[] } {
  const issues: RowIssue[] = [];
  const fail = (field: string, message: string) =>
    issues.push({ line, field, message });

  const companyNumber = raw["company_number"] ?? "";
  if (!CIN_PATTERN.test(companyNumber)) {
    fail("company_number", `Not a valid CIN: "${companyNumber}"`);
  }

  const name = raw["name"] ?? "";
  if (name.trim() === "") fail("name", "Company name is empty");

  const oldName = raw["old_name"] ?? "";
  // A blank former name means "never renamed", so it becomes null rather than "".
  const formerName = oldName.trim() === "" ? null : oldName;

  const state = raw["state"] ?? "";
  if (state.trim() === "") fail("state", "State is empty");

  const incorporated = raw["incorporated"] ?? "";
  if (!isRealDate(incorporated)) {
    fail("incorporated", `Not a valid YYYY-MM-DD date: "${incorporated}"`);
  }

  const status = raw["status"] ?? "";
  if (!isCompanyStatus(status)) {
    fail("status", `Unknown status: "${status}"`);
  }

  const capital = raw["paid_up_capital_inr"] ?? "";
  if (!INTEGER_PATTERN.test(capital)) {
    fail("paid_up_capital_inr", `Not a whole number of rupees: "${capital}"`);
  }

  // The second condition is redundant for the issue list, but it also narrows
  // `status` to CompanyStatus for TypeScript, so it stays.
  if (issues.length > 0 || !isCompanyStatus(status)) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    company: {
      companyNumber,
      name,
      formerName,
      state,
      incorporated,
      status,
      paidUpCapitalInr: Number(capital),
    },
  };
}
