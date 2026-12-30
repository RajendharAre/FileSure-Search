import { useEffect, useMemo, useState } from "react";
import { ErrorPanel } from "./components/ErrorPanel";
import { EmptyState } from "./components/EmptyState";
import { FilterBar } from "./components/FilterBar";
import { Footer, Header } from "./components/Header";
import { LoadingPanel } from "./components/Panels";
import { NoResults } from "./components/NoResults";
import { ResultsList } from "./components/ResultsList";
import { SearchBar } from "./components/SearchBar";
import { hasActiveFilters, NO_FILTERS, type SearchFilters } from "./search/filter";
import { buildSearchIndex, type SearchIndex } from "./search/searchIndex";
import { search, type SearchResponse } from "./search/search";
import type { Company } from "./types/company";

/** What the app knows about the dataset at any moment. */
type DataState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; index: SearchIndex; states: string[] };

/**
 * Loads the bundled dataset asynchronously. The import is dynamic, so the CSV and
 * the parser are fetched and parsed after the first paint, and the loading state is
 * shown for real work rather than a timer.
 */
function useDataset(attempt: number): DataState {
  const [state, setState] = useState<DataState>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    import("./data/companies")
      .then(({ bundledLoad }) => {
        if (cancelled) return;
        if (bundledLoad.fatalError) {
          setState({ kind: "error", message: bundledLoad.fatalError });
          return;
        }
        if (bundledLoad.companies.length === 0) {
          setState({ kind: "error", message: "The dataset contains no valid company records." });
          return;
        }
        const states = [...new Set(bundledLoad.companies.map((c: Company) => c.state))].sort();
        setState({ kind: "ready", index: buildSearchIndex(bundledLoad.companies), states });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const detail = error instanceof Error ? error.message : "Unknown error";
        setState({ kind: "error", message: `Loading failed: ${detail}` });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return state;
}

/** One sentence, in one text node, so screen readers and tests read it as a whole. */
function summaryText(count: number, filtered: boolean): string {
  const noun = count === 1 ? "company" : "companies";
  const scope = filtered ? " with the selected filters" : "";
  return `${count} ${noun} found${scope}. Sorted by how closely each one matches.`;
}

const REJECTION_STATUSES = ["invalid", "too_long", "too_short", "too_generic"] as const;

export function App() {
  const [attempt, setAttempt] = useState(0);
  const data = useDataset(attempt);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<SearchFilters>(NO_FILTERS);

  const response: SearchResponse | null = useMemo(() => {
    if (data.kind !== "ready") return null;
    return search(data.index, query, { filters });
  }, [data, query, filters]);

  const filtersActive = hasActiveFilters(filters);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="sr-only">FileSure company search</h1>

        {data.kind === "loading" && <LoadingPanel />}

        {data.kind === "error" && <ErrorPanel message={data.message} onRetry={() => setAttempt((n) => n + 1)} />}

        {data.kind === "ready" && response && (
          <div className="space-y-6">
            <section aria-label="Search" className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
              <SearchBar
                value={query}
                onChange={setQuery}
                message={
                  response.status !== "ok" && REJECTION_STATUSES.includes(response.status as (typeof REJECTION_STATUSES)[number])
                    ? response.message
                    : null
                }
              />
              <FilterBar states={data.states} filters={filters} onChange={setFilters} />
            </section>

            <section aria-label="Results" aria-live="polite">
              {response.status === "empty" && <EmptyState onExample={setQuery} />}

              {response.status === "ok" && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-600">{summaryText(response.results.length, filtersActive)}</p>
                  <ResultsList results={response.results} />
                </div>
              )}

              {response.status === "no_matches" && (
                <NoResults
                  query={query.trim()}
                  filtersActive={filtersActive}
                  matchCountWithoutFilters={response.matchCountWithoutFilters}
                  onClearFilters={() => setFilters(NO_FILTERS)}
                  onExample={setQuery}
                />
              )}

            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
