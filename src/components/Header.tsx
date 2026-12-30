export function Header() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white"
          >
            FS
          </span>
          <div>
            <p className="text-base font-semibold leading-tight text-slate-900">FileSure</p>
            <p className="text-xs text-slate-500">Company search</p>
          </div>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 ring-1 ring-inset ring-amber-200">
          Demo data: fictional companies
        </span>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-6 text-xs leading-relaxed text-slate-500 sm:px-6">
        This is a demonstration built for a take-home assignment. The 600 companies are fictional and are not official
        Ministry of Corporate Affairs records. Search results are for identification only and are not legal or
        financial advice.
      </div>
    </footer>
  );
}
