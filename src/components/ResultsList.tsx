import type { SearchResult } from "../search/search";
import { ResultCard } from "./ResultCard";

export function ResultsList({ results }: { results: SearchResult[] }) {
  return (
    <ul className="space-y-4" aria-label="Search results">
      {results.map((result) => (
        <li key={result.company.companyNumber}>
          <ResultCard result={result} />
        </li>
      ))}
    </ul>
  );
}
