/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowUpRight, History } from 'lucide-react';
import type { StockResearchError, StockResearchResult } from './shared/types';
import { validateTickerInput } from './utils/formatters';
import { Header } from './components/Header';
import { TickerSearchForm } from './components/TickerSearchForm';
import { StockQuoteCard } from './components/StockQuoteCard';
import { ArticlesList } from './components/ArticlesList';
import { ResearchSkeleton } from './components/ResearchSkeleton';

const RECENT_TICKERS_STORAGE_KEY = 'meridian_recent_tickers_v1';
const MAX_RECENT_TICKERS = 6;

interface RecentEntry {
  ticker: string;
  companyName: string;
}

function loadRecentTickers(): RecentEntry[] {
  try {
    const raw = window.localStorage.getItem(RECENT_TICKERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentEntry =>
          item &&
          typeof item.ticker === 'string' &&
          typeof item.companyName === 'string'
      )
      .slice(0, MAX_RECENT_TICKERS);
  } catch {
    return [];
  }
}

function saveRecentTickers(entries: RecentEntry[]) {
  try {
    window.localStorage.setItem(
      RECENT_TICKERS_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_RECENT_TICKERS))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const [tickerInput, setTickerInput] = useState('');
  const [activeTicker, setActiveTicker] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    'idle'
  );
  const [result, setResult] = useState<StockResearchResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recentTickers, setRecentTickers] = useState<RecentEntry[]>(() =>
    loadRecentTickers()
  );

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function executeResearch(rawTicker: string) {
    const validation = validateTickerInput(rawTicker);
    if (!validation.ok) {
      setStatus('error');
      setErrorMessage(validation.error);
      return;
    }

    const ticker = validation.ticker;
    setTickerInput(ticker);
    setActiveTicker(ticker);
    setStatus('loading');
    setErrorMessage(null);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker }),
        signal: controller.signal,
      });

      const data = (await response.json()) as
        | StockResearchResult
        | StockResearchError;

      if (!response.ok || 'error' in data) {
        const message =
          'error' in data && data.error
            ? data.error
            : 'Unable to retrieve stock data right now. Please try again.';
        setStatus('error');
        setErrorMessage(message);
        return;
      }

      setResult(data);
      setStatus('success');

      setRecentTickers((prev) => {
        const filtered = prev.filter((item) => item.ticker !== data.quote.ticker);
        const updated = [
          {
            ticker: data.quote.ticker,
            companyName: data.quote.companyName,
          },
          ...filtered,
        ].slice(0, MAX_RECENT_TICKERS);
        saveRecentTickers(updated);
        return updated;
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setStatus('error');
      setErrorMessage(
        'Network error while contacting the research server. Please check your connection and try again.'
      );
    }
  }

  function handleReset() {
    abortRef.current?.abort();
    setTickerInput('');
    setActiveTicker('');
    setResult(null);
    setErrorMessage(null);
    setStatus('idle');
  }

  function handleClearHistory() {
    setRecentTickers([]);
    try {
      window.localStorage.removeItem(RECENT_TICKERS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <Header
        hasResult={status === 'success' || status === 'error'}
        isLoading={status === 'loading'}
        onReset={handleReset}
        onQuickLookup={executeResearch}
      />

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <TickerSearchForm
          tickerInput={tickerInput}
          isLoading={status === 'loading'}
          onTickerInputChange={setTickerInput}
          onSubmit={executeResearch}
        />

        {status === 'error' && errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50/70 p-5 sm:p-6"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertCircle
                  aria-hidden="true"
                  className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                />
                <div>
                  <h2 className="font-display text-sm font-semibold text-red-900">
                    Unable to Complete Research
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-red-800">
                    {errorMessage}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeTicker && (
                  <button
                    type="button"
                    onClick={() => executeResearch(activeTicker)}
                    className="min-h-[40px] rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-medium text-red-900 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Retry {activeTicker}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium text-red-800 hover:bg-red-100/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}

        {status === 'loading' && <ResearchSkeleton ticker={activeTicker} />}

        {status === 'success' && result && (
          <div className="space-y-8">
            <StockQuoteCard quote={result.quote} summary={result.summary} />
            <ArticlesList
              articles={result.articles}
              ticker={result.quote.ticker}
              searchQueries={result.searchQueries}
            />
          </div>
        )}

        {status === 'idle' && (
          <section
            id="results"
            aria-label="Workspace overview"
            className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Ready for Equity Lookup
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Submit a ticker symbol above to view its latest market price,
              session price movement, and three recent news articles with direct
              publisher links.
            </p>
            <dl className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  01. Live Market Quote
                </dt>
                <dd className="mt-1 text-sm text-slate-700">
                  Real-time share price, company name, and daily price movement
                  retrieved from external market feeds.
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  02. Grounded News Coverage
                </dt>
                <dd className="mt-1 text-sm text-slate-700">
                  Three recent articles linked directly to their financial news
                  sources using Google Search Grounding.
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  03. Error Safeguards
                </dt>
                <dd className="mt-1 text-sm text-slate-700">
                  Immediate validation for malformed inputs, unknown ticker
                  symbols, and upstream service interruptions.
                </dd>
              </div>
            </dl>
          </section>
        )}

        <section id="recent" aria-label="Recent Lookups" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <History aria-hidden="true" className="h-4 w-4 text-slate-500" />
              <h3 className="font-display text-sm font-semibold text-slate-800">
                Recent Lookups
              </h3>
            </div>
            {recentTickers.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline underline-offset-4 cursor-pointer"
              >
                Clear history
              </button>
            )}
          </div>

          {recentTickers.length === 0 ? (
            <p className="rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-500">
              Tickers you research will appear here for quick one-click re-entry.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recentTickers.map((item) => (
                <button
                  key={item.ticker}
                  type="button"
                  disabled={status === 'loading'}
                  onClick={() => executeResearch(item.ticker)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left hover:border-slate-400 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <div className="min-w-0">
                    <span className="block font-mono text-sm font-semibold text-slate-900">
                      {item.ticker}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {item.companyName}
                    </span>
                  </div>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-slate-400"
                  />
                </button>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>Meridian Stock Research</span>
          <span>Market quotes and news links are for informational research only.</span>
        </div>
      </footer>
    </div>
  );
}
