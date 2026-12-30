import type { ReactNode } from "react";

/** Shared container for the loading, empty, error and no-result panels. */
export function Panel({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "error" }) {
  const toneClass = tone === "error" ? "border-rose-200 bg-rose-50" : "border-slate-200 bg-white";
  return <div className={`rounded-xl border p-6 text-center shadow-sm sm:p-8 ${toneClass}`}>{children}</div>;
}

export function LoadingPanel() {
  return (
    <div role="status" aria-live="polite" className="space-y-4" data-testid="loading">
      <p className="text-center text-sm text-slate-600">Loading company records…</p>
      {[0, 1].map((i) => (
        <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white p-5">
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className="h-8 rounded bg-slate-100" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
