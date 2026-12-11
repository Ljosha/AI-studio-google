interface HeaderProps {
  hasResult: boolean;
  isLoading: boolean;
  onReset: () => void;
  onQuickLookup: (ticker: string) => void;
}

export function Header({
  hasResult,
  isLoading,
  onReset,
  onQuickLookup,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-8 px-4 py-4 sm:px-6 lg:px-8">
        <a
          href="#lookup"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Meridian Research
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#lookup"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Ticker Lookup
          </a>
          <a
            href="#results"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Market Quote
          </a>
          <a
            href="#articles"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Recent Coverage
          </a>
          <a
            href="#recent"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Recent History
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {hasResult ? (
            <button
              type="button"
              onClick={onReset}
              disabled={isLoading}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Clear Results
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onQuickLookup('AAPL')}
              disabled={isLoading}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              {isLoading ? 'Loading...' : 'Sample: AAPL'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
