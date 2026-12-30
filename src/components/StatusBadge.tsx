import type { CompanyStatus } from "../types/company";

/** Colour plus text, so the status is never conveyed by colour alone. */
const STYLES: Record<CompanyStatus, string> = {
  Active: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  "Strike Off": "bg-rose-50 text-rose-800 ring-rose-200",
  "Under Liquidation": "bg-amber-50 text-amber-900 ring-amber-200",
  Amalgamated: "bg-slate-100 text-slate-700 ring-slate-300",
};

export function StatusBadge({ status }: { status: CompanyStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[status]}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
