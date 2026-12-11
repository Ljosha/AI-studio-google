interface ResearchSkeletonProps {
  ticker: string;
}

export function ResearchSkeleton({ ticker }: ResearchSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-6"
    >
      <p className="px-1 text-sm font-medium text-slate-600">
        Fetching live quote for{' '}
        <span className="font-mono font-semibold text-slate-900">{ticker}</span>{' '}
        and searching recent news coverage...
      </p>

      <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3 flex-1">
            <div className="h-8 w-56 rounded bg-slate-200" />
            <div className="h-4 w-48 rounded bg-slate-100" />
            <div className="mt-4 h-4 w-full max-w-xl rounded bg-slate-100" />
            <div className="h-4 w-4/5 max-w-lg rounded bg-slate-100" />
          </div>
          <div className="space-y-2 md:text-right">
            <div className="h-3 w-20 rounded bg-slate-100 md:ml-auto" />
            <div className="h-10 w-32 rounded bg-slate-200 md:ml-auto" />
            <div className="h-4 w-28 rounded bg-slate-100 md:ml-auto" />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-6 border-t border-slate-200 pt-5 sm:grid-cols-4">
          {[0, 1, 2, 3].map((slot) => (
            <div key={slot} className="space-y-2">
              <div className="h-3 w-24 rounded bg-slate-100" />
              <div className="h-4 w-28 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>

      <div className="animate-pulse divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {[0, 1, 2].map((slot) => (
          <div key={slot} className="space-y-2.5 p-5 sm:p-6">
            <div className="h-3 w-32 rounded bg-slate-100" />
            <div className="h-5 w-3/4 rounded bg-slate-200" />
            <div className="h-4 w-full max-w-2xl rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
