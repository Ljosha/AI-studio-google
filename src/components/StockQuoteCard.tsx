import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import type { StockQuote } from '../shared/types';
import {
  formatCurrency,
  formatPriceMovement,
  formatVolume,
} from '../utils/formatters';

interface StockQuoteCardProps {
  quote: StockQuote;
  summary: string;
}

export function StockQuoteCard({ quote, summary }: StockQuoteCardProps) {
  const movement = formatPriceMovement(
    quote.change,
    quote.changePercent,
    quote.currency
  );

  const movementColorClass =
    movement.direction === 'up'
      ? 'text-emerald-700'
      : movement.direction === 'down'
        ? 'text-red-700'
        : 'text-slate-600';

  const dayRange =
    quote.dayLow !== null && quote.dayHigh !== null
      ? `${formatCurrency(quote.dayLow, quote.currency)} – ${formatCurrency(
          quote.dayHigh,
          quote.currency
        )}`
      : '—';

  const fiftyTwoWeekRange =
    quote.fiftyTwoWeekLow !== null && quote.fiftyTwoWeekHigh !== null
      ? `${formatCurrency(
          quote.fiftyTwoWeekLow,
          quote.currency
        )} – ${formatCurrency(quote.fiftyTwoWeekHigh, quote.currency)}`
      : '—';

  return (
    <section
      id="results"
      aria-label="Stock Quote Summary"
      className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {quote.companyName}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="font-mono font-semibold text-slate-800">
                {quote.ticker}
              </span>
              <span aria-hidden="true">·</span>
              <span>{quote.exchange}</span>
              <span aria-hidden="true">·</span>
              <span>{quote.currency}</span>
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span>{quote.dataSource}</span>
          </div>

          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-700">
            {summary}
          </p>
        </div>

        <div className="shrink-0 md:text-right">
          <p className="text-xs font-medium text-slate-500">Latest Price</p>
          <p
            data-testid="latest-price"
            className="mt-1 font-mono text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums text-slate-900"
          >
            {formatCurrency(quote.price, quote.currency)}
          </p>
          <div
            data-testid="price-movement"
            className={`mt-1.5 inline-flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums ${movementColorClass}`}
          >
            {movement.direction === 'up' && (
              <TrendingUp aria-hidden="true" className="h-4 w-4 shrink-0" />
            )}
            {movement.direction === 'down' && (
              <TrendingDown aria-hidden="true" className="h-4 w-4 shrink-0" />
            )}
            {movement.direction === 'flat' && (
              <Minus aria-hidden="true" className="h-4 w-4 shrink-0" />
            )}
            <span>{movement.directionLabel}</span>
            <span>{movement.changeText}</span>
            <span>({movement.percentText})</span>
          </div>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-6 border-t border-slate-200 pt-5 sm:grid-cols-4">
        <div>
          <dt className="text-xs font-medium text-slate-500">Previous Close</dt>
          <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-slate-900">
            {formatCurrency(quote.previousClose, quote.currency)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Day Range</dt>
          <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-slate-900">
            {dayRange}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">52-Week Range</dt>
          <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-slate-900">
            {fiftyTwoWeekRange}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Session Volume</dt>
          <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-slate-900">
            {formatVolume(quote.volume)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
