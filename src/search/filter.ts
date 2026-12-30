import type { Company, CompanyStatus } from "../types/company";

/**
 * Step 7 of searching: state and status filters.
 *
 * A filter is an exact match on the original stored value. Filters never change a
 * company's score; they only decide whether a scored company is shown.
 */
export interface SearchFilters {
  state: string | null;
  status: CompanyStatus | null;
}

export const NO_FILTERS: SearchFilters = { state: null, status: null };

export function hasActiveFilters(filters: SearchFilters): boolean {
  return filters.state !== null || filters.status !== null;
}

export function matchesFilters(company: Company, filters: SearchFilters): boolean {
  if (filters.state !== null && company.state !== filters.state) return false;
  if (filters.status !== null && company.status !== filters.status) return false;
  return true;
}
