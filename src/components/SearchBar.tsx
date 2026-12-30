import type { FormEvent } from "react";

export const SEARCH_MAX_LENGTH = 500;

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  /** A validation message from the search engine, shown under the field. */
  message: string | null;
}

export function SearchBar({ value, onChange, message }: SearchBarProps) {
  const hintId = "search-hint";
  const messageId = "search-message";

  function preventSubmitReload(event: FormEvent) {
    // Results update as the user types, so pressing Enter only needs to stop the page reloading.
    event.preventDefault();
  }

  return (
    <form role="search" onSubmit={preventSubmitReload} className="w-full">
      <label htmlFor="company-search" className="block text-sm font-medium text-slate-700">
        Company name, former name or CIN
      </label>
      <div className="relative mt-2">
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
            <path
              fillRule="evenodd"
              d="M8.5 3a5.5 5.5 0 013.9 9.4l3.6 3.6a.75.75 0 11-1.06 1.06l-3.6-3.6A5.5 5.5 0 118.5 3zm0 1.5a4 4 0 100 8 4 4 0 000-8z"
              clipRule="evenodd"
            />
          </svg>
        </span>
        <input
          id="company-search"
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="e.g. Aarohan Steels Pvt Ltd, Quilon Agro, U63241…"
          maxLength={SEARCH_MAX_LENGTH}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-describedby={message ? `${hintId} ${messageId}` : hintId}
          aria-invalid={message ? true : undefined}
          className="block w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-4 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 sm:text-sm"
        />
      </div>
      <p id={hintId} className="mt-2 text-xs text-slate-500">
        Misspelt names, abbreviations like “Pvt Ltd”, former names and full or partial CINs are all accepted.
      </p>
      <div id={messageId} aria-live="polite" className="min-h-[1.25rem]">
        {message && <p className="mt-2 text-sm font-medium text-rose-700">{message}</p>}
      </div>
    </form>
  );
}
