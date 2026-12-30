import type { CompanyStatus } from "../types/company";
import { COMPANY_STATUSES } from "../types/company";
import type { SearchFilters } from "../search/filter";

interface FilterBarProps {
  states: string[];
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

const selectClass =
  "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-8 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30";

export function FilterBar({ states, filters, onChange }: FilterBarProps) {
  const activeCount = (filters.state ? 1 : 0) + (filters.status ? 1 : 0);

  return (
    <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <legend className="sr-only">Filter results</legend>
      <div>
        <label htmlFor="filter-state" className="text-sm font-medium text-slate-700">
          State
        </label>
        <select
          id="filter-state"
          className={selectClass}
          value={filters.state ?? ""}
          onChange={(event) => onChange({ ...filters, state: event.target.value || null })}
        >
          <option value="">All states</option>
          {states.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="filter-status" className="text-sm font-medium text-slate-700">
          Company status
        </label>
        <select
          id="filter-status"
          className={selectClass}
          value={filters.status ?? ""}
          onChange={(event) =>
            onChange({ ...filters, status: (event.target.value || null) as CompanyStatus | null })
          }
        >
          <option value="">All statuses</option>
          {COMPANY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>
      <p className="sr-only" aria-live="polite">
        {activeCount === 0 ? "No filters applied" : `${activeCount} filter${activeCount > 1 ? "s" : ""} applied`}
      </p>
    </fieldset>
  );
}
