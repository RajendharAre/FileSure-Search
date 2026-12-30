import type { SearchResult } from "../search/search";
import { formatDate, formatRupees } from "../format";
import { CopyButton } from "./CopyButton";
import { StatusBadge } from "./StatusBadge";

export function ResultCard({ result }: { result: SearchResult }) {
  const { company, tierLabel, reasons, sameNameAndStateCount } = result;
  const headingId = `company-${company.companyNumber}`;

  return (
    <article aria-labelledby={headingId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={headingId} className="break-words text-base font-semibold text-slate-900 sm:text-lg">
            {company.name}
          </h3>
          {company.formerName !== null && (
            <p className="mt-0.5 text-sm text-slate-600">
              <span className="text-slate-500">Formerly:</span> {company.formerName}
            </p>
          )}
        </div>
        <StatusBadge status={company.status} />
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">CIN</dt>
          <dd className="mt-0.5 flex items-center gap-1">
            <span className="break-all font-mono text-slate-900">{company.companyNumber}</span>
            <CopyButton value={company.companyNumber} label="CIN" />
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">State</dt>
          <dd className="mt-0.5 text-slate-900">{company.state}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Incorporated</dt>
          <dd className="mt-0.5 text-slate-900">{formatDate(company.incorporated)}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Paid-up capital</dt>
          <dd className="mt-0.5 text-slate-900">{formatRupees(company.paidUpCapitalInr)}</dd>
        </div>
      </dl>

      {sameNameAndStateCount > 1 && (
        <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
          {sameNameAndStateCount} companies share this name and state. Compare the CIN and incorporation date
          before choosing.
        </p>
      )}

      <div className="mt-4 border-t border-slate-100 pt-3">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Why this result</p>
        <p className="mt-1 text-sm font-medium text-indigo-800">{tierLabel}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-600">
          {reasons.map((reason) => (
            <li key={reason} className="break-words">
              {reason}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
