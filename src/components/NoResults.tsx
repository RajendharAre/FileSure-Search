import { EXAMPLE_SEARCHES } from "./EmptyState";
import { Panel } from "./Panels";

interface NoResultsProps {
  query: string;
  filtersActive: boolean;
  matchCountWithoutFilters: number | null;
  onClearFilters: () => void;
  onExample: (query: string) => void;
}

export function NoResults({
  query,
  filtersActive,
  matchCountWithoutFilters,
  onClearFilters,
  onExample,
}: NoResultsProps) {
  const hiddenByFilters = filtersActive && matchCountWithoutFilters !== null && matchCountWithoutFilters > 0;

  return (
    <Panel>
      <h2 className="text-lg font-semibold text-slate-900">
        {hiddenByFilters ? "No companies match these filters" : `No companies match “${query}”`}
      </h2>

      {hiddenByFilters ? (
        <>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
            {matchCountWithoutFilters === 1 ? "One company matches" : `${matchCountWithoutFilters} companies match`}
            {" "}your search without the filters. Clearing the filters will show them.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            Clear filters
          </button>
        </>
      ) : (
        <>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">Try one of these:</p>
          <ul className="mx-auto mt-3 max-w-md space-y-1.5 text-left text-sm text-slate-700">
            <li>• Check the spelling, or remove one word.</li>
            <li>• Search the former name, if the company has changed its name.</li>
            <li>• Search by CIN. It is a 21-character number such as U63241UP2023PTC100000.</li>
            {filtersActive && <li>• Remove the state or status filter.</li>}
          </ul>
          <p className="mt-6 text-xs font-medium uppercase tracking-wide text-slate-500">Or try an example</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {EXAMPLE_SEARCHES.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => onExample(example.label)}
                className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {example.label}
              </button>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}
