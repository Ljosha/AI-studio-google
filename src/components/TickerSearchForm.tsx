import type { FormEvent } from 'react';
import { Search } from 'lucide-react';

const SUGGESTED_TICKERS = ['AAPL', 'NVDA', 'MSFT', 'GOOGL', 'AMZN', 'TSLA'];

interface TickerSearchFormProps {
  tickerInput: string;
  isLoading: boolean;
  onTickerInputChange: (value: string) => void;
  onSubmit: (ticker: string) => void;
}

export function TickerSearchForm({
  tickerInput,
  isLoading,
  onTickerInputChange,
  onSubmit,
}: TickerSearchFormProps) {
  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(tickerInput);
  }

  return (
    <section
      id="lookup"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="max-w-2xl">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
          Equity Price &amp; News Research
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          Enter any public stock ticker to fetch its live market quote and three
          recent news articles grounded via Google Search.
        </p>
      </div>

      <form
        onSubmit={handleFormSubmit}
        noValidate
        className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="ticker-input"
            className="block text-sm font-medium text-slate-700"
          >
            Stock Ticker Symbol
          </label>
          <div className="relative mt-1.5">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              id="ticker-input"
              name="ticker"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={tickerInput}
              onChange={(e) => onTickerInputChange(e.target.value.toUpperCase())}
              placeholder="e.g. AAPL, NVDA, MSFT"
              disabled={isLoading}
              className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2.5 font-mono text-sm font-medium uppercase tracking-wide text-slate-900 placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-blue-700 focus:outline-2 focus:outline-offset-0 focus:outline-blue-700/20 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="min-h-[44px] rounded-lg bg-slate-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-800 active:bg-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          {isLoading ? 'Researching...' : 'Research Stock'}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 mr-1">
          Quick symbols:
        </span>
        {SUGGESTED_TICKERS.map((symbol) => (
          <button
            key={symbol}
            type="button"
            disabled={isLoading}
            onClick={() => onSubmit(symbol)}
            className="min-h-[36px] rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-white hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {symbol}
          </button>
        ))}
      </div>
    </section>
  );
}
