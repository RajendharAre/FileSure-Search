/**
 * Canonical company record, built from one CSV row.
 *
 * Values are stored exactly as they appear in the dataset (apart from type
 * conversion). Normalised forms used for searching are computed separately in
 * src/search and never replace these fields, so the UI always shows original text.
 */
export const COMPANY_STATUSES = [
  "Active",
  "Amalgamated",
  "Strike Off",
  "Under Liquidation",
] as const;

export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export interface Company {
  /** Corporate Identification Number, 21 characters, stored as given. */
  companyNumber: string;
  /** Current registered name, as given. */
  name: string;
  /** Former name, or null when the dataset cell is blank. */
  formerName: string | null;
  /** State of registration, as given. */
  state: string;
  /** Incorporation date in YYYY-MM-DD form. */
  incorporated: string;
  status: CompanyStatus;
  /** Paid-up capital in rupees. Converted from text to a number once, at load time. */
  paidUpCapitalInr: number;
}

/** The exact column names the CSV must contain, in order. */
export const REQUIRED_COLUMNS = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr",
] as const;

/** One problem found in a row. Line numbers are 1-based and count the header as line 1. */
export interface RowIssue {
  line: number;
  field: string;
  message: string;
}
