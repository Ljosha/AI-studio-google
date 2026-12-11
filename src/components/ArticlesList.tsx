import { ExternalLink } from 'lucide-react';
import type { NewsArticle } from '../shared/types';

interface ArticlesListProps {
  articles: NewsArticle[];
  ticker: string;
  searchQueries: string[];
}

export function ArticlesList({
  articles,
  ticker,
  searchQueries,
}: ArticlesListProps) {
  return (
    <section id="articles" aria-label="Recent Related Articles" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
        <h3 className="font-display text-lg font-semibold text-slate-900">
          Recent Related Articles
        </h3>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="tabular-nums">
            {articles.length} {articles.length === 1 ? 'article' : 'articles'}
          </span>
          <span aria-hidden="true">·</span>
          <span>Google Search Grounding</span>
        </div>
      </div>

      {articles.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          No recent grounded news articles were returned for {ticker} in this
          search pass.
        </div>
      ) : (
        <ol
          data-testid="articles-list"
          className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white"
        >
          {articles.map((article, index) => (
            <li
              key={`${article.url}-${index}`}
              className="p-5 sm:p-6 transition-colors hover:bg-slate-50/70 first:rounded-t-xl last:rounded-b-xl"
            >
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-medium tabular-nums text-slate-700">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700">
                  {article.source}
                </span>
              </div>

              <h4 className="mt-2 font-display text-base sm:text-lg font-semibold leading-snug text-slate-900">
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group text-slate-900 hover:text-blue-700 hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <span>{article.title}</span>
                  <ExternalLink
                    aria-hidden="true"
                    className="ml-1.5 inline-block h-3.5 w-3.5 -translate-y-0.5 text-slate-400 group-hover:text-blue-700 transition-colors"
                  />
                </a>
              </h4>

              {article.summary && (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 max-w-3xl">
                  {article.summary}
                </p>
              )}

              <div className="mt-2.5">
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline underline-offset-4"
                >
                  Read on {article.source}
                </a>
              </div>
            </li>
          ))}
        </ol>
      )}

      {searchQueries.length > 0 && (
        <p className="px-1 text-xs text-slate-500">
          Search query used: {searchQueries.join(' · ')}
        </p>
      )}
    </section>
  );
}
