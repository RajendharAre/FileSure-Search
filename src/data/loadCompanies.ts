import Papa from "papaparse";
import { REQUIRED_COLUMNS, type Company, type RowIssue } from "../types/company";
import { validateRow, type RawRow } from "./validateRow";

export interface LoadResult {
  companies: Company[];
  /** Rows that failed validation, with the reasons. Empty for the bundled dataset. */
  issues: RowIssue[];
  /** Number of data rows read from the file, excluding the header. */
  rowsRead: number;
  /** Set when the file cannot be used at all (for example, a missing column). */
  fatalError: string | null;
}

/**
 * Parses CSV text into validated Company records.
 *
 * Pure function: takes text, returns data. It does not fetch or touch the DOM,
 * so it can be tested directly with a string.
 */
export function loadCompanies(csvText: string): LoadResult {
  const parsed = Papa.parse<RawRow>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    // Keep every cell as text. Auto-conversion would turn values like "1" into
    // numbers and could mangle identifiers; we convert the fields we need ourselves.
    dynamicTyping: false,
  });

  const headerFields = parsed.meta.fields ?? [];
  const missing = REQUIRED_COLUMNS.filter((c) => !headerFields.includes(c));
  if (missing.length > 0) {
    return {
      companies: [],
      issues: [],
      rowsRead: 0,
      fatalError: `CSV is missing required column(s): ${missing.join(", ")}`,
    };
  }

  // PapaParse reports structural problems (for example, wrong field counts) separately.
  const issues: RowIssue[] = parsed.errors.map((e) => ({
    line: (e.row ?? 0) + 2, // +1 for 0-based index, +1 for the header line
    field: "(row)",
    message: e.message,
  }));

  const companies: Company[] = [];
  parsed.data.forEach((raw, index) => {
    // Line numbers count the header as line 1, so data row index 0 is line 2.
    const line = index + 2;
    const result = validateRow(raw, line);
    if (result.ok) companies.push(result.company);
    else issues.push(...result.issues);
  });

  return {
    companies,
    issues,
    rowsRead: parsed.data.length,
    fatalError: null,
  };
}
