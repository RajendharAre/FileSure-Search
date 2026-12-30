import { Panel } from "./Panels";

export const EXAMPLE_SEARCHES = [
  { label: "Aarohan Steels Pvt Ltd", hint: "abbreviation" },
  { label: "Quilon Agro", hint: "misspelt" },
  { label: "Parvatiya Logistics Pvt Ltd", hint: "former name" },
  { label: "U63241", hint: "partial CIN" },
] as const;

export function EmptyState({ onExample }: { onExample: (query: string) => void }) {
  return (
    <Panel>
      <h2 className="text-lg font-semibold text-slate-900">Find the right company, even from an incomplete name</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
        Search by registered name, a former name, or the company identification number (CIN). Results show the
        CIN, incorporation date and status, so companies with similar names can be told apart.
      </p>
      <p className="mt-6 text-xs font-medium uppercase tracking-wide text-slate-500">Try an example</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {EXAMPLE_SEARCHES.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => onExample(example.label)}
            className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {example.label}
            <span className="ml-1.5 text-xs text-slate-400">({example.hint})</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}
