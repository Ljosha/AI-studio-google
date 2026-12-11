import type { NewsArticle, StockQuote } from '../src/shared/types.ts';

export class InvalidTickerError extends Error {
  constructor(ticker: string, message?: string) {
    super(
      message ??
        `Ticker "${ticker}" was not found. Please check the stock symbol and try again.`
    );
    this.name = 'InvalidTickerError';
  }
}

export class ExternalStockApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ExternalStockApiError';
  }
}

const TICKER_PATTERN = /^[A-Z0-9.\-^=]{1,12}$/;

export function normalizeTicker(
  input: unknown
): { ok: true; ticker: string } | { ok: false; error: string } {
  if (typeof input !== 'string') {
    return { ok: false, error: 'Please enter a stock ticker symbol.' };
  }
  const cleaned = input.trim().toUpperCase();
  if (!cleaned) {
    return { ok: false, error: 'Please enter a stock ticker symbol.' };
  }
  if (!TICKER_PATTERN.test(cleaned)) {
    return {
      ok: false,
      error:
        'Ticker symbols must be 1–12 characters using letters, numbers, or . - ^ =',
    };
  }
  return { ok: true, ticker: cleaned };
}

export function sanitizeExternalUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') {
    return null;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

const KNOWN_PUBLISHERS: Record<string, string> = {
  'reuters.com': 'Reuters',
  'cnbc.com': 'CNBC',
  'finance.yahoo.com': 'Yahoo Finance',
  'yahoo.com': 'Yahoo Finance',
  'wsj.com': 'Wall Street Journal',
  'bloomberg.com': 'Bloomberg',
  'ft.com': 'Financial Times',
  'marketwatch.com': 'MarketWatch',
  'barrons.com': "Barron's",
  'fool.com': 'The Motley Fool',
  'seekingalpha.com': 'Seeking Alpha',
  'investing.com': 'Investing.com',
  'apnews.com': 'Associated Press',
  'forbes.com': 'Forbes',
  'benzinga.com': 'Benzinga',
  'investors.com': "Investor's Business Daily",
  'nasdaq.com': 'Nasdaq',
  'morningstar.com': 'Morningstar',
  'businessinsider.com': 'Business Insider',
  'nytimes.com': 'The New York Times',
  'bbc.com': 'BBC',
  'bbc.co.uk': 'BBC',
  'thestreet.com': 'TheStreet',
  'zacks.com': 'Zacks',
  'tipranks.com': 'TipRanks',
  'cnn.com': 'CNN Business',
  'kiplinger.com': 'Kiplinger',
};

function normalizeDomainToPublisher(hostOrTitle: string): string {
  const cleaned = hostOrTitle
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .trim();

  if (KNOWN_PUBLISHERS[cleaned]) {
    return KNOWN_PUBLISHERS[cleaned];
  }

  for (const [domain, name] of Object.entries(KNOWN_PUBLISHERS)) {
    if (cleaned === domain || cleaned.endsWith(`.${domain}`)) {
      return name;
    }
  }

  const label = cleaned.split('.')[0] ?? cleaned;
  if (!label) {
    return 'Financial News';
  }
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function deriveSourceName(rawSourceOrTitle: string | undefined, url: string): string {
  const trimmed = (rawSourceOrTitle ?? '').trim();

  if (trimmed && !trimmed.includes(' ') && trimmed.includes('.')) {
    return normalizeDomainToPublisher(trimmed);
  }

  if (trimmed && trimmed.length <= 40 && !trimmed.startsWith('http')) {
    return trimmed;
  }

  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('vertexaisearch.cloud.google.com')) {
      return normalizeDomainToPublisher(parsed.hostname);
    }
  } catch {
    // ignore invalid URL parse
  }

  if (trimmed) {
    return trimmed;
  }
  return 'Financial News';
}

interface YahooChartPayload {
  chart?: {
    result?: Array<{
      meta?: {
        symbol?: string;
        longName?: string;
        shortName?: string;
        currency?: string;
        exchangeName?: string;
        fullExchangeName?: string;
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
        fulldayChange?: number;
        fulldayChangePercent?: number;
        regularMarketChangePercent?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
        fiftyTwoWeekHigh?: number;
        fiftyTwoWeekLow?: number;
        regularMarketVolume?: number;
        regularMarketTime?: number;
      };
    }>;
    error?: {
      code?: string;
      description?: string;
    } | null;
  };
}

export function parseYahooChartResponse(
  payload: unknown,
  requestedTicker: string
): StockQuote {
  const data = payload as YahooChartPayload | null;
  if (!data?.chart) {
    throw new ExternalStockApiError('Market data service returned an unexpected response.');
  }

  if (data.chart.error) {
    throw new InvalidTickerError(requestedTicker);
  }

  const meta = data.chart.result?.[0]?.meta;
  if (!meta || typeof meta.regularMarketPrice !== 'number' || Number.isNaN(meta.regularMarketPrice)) {
    throw new InvalidTickerError(requestedTicker);
  }

  const price = Number(meta.regularMarketPrice.toFixed(4));
  const previousCloseRaw =
    typeof meta.previousClose === 'number'
      ? meta.previousClose
      : typeof meta.chartPreviousClose === 'number'
        ? meta.chartPreviousClose
        : null;

  const change =
    typeof meta.fulldayChange === 'number' && !Number.isNaN(meta.fulldayChange)
      ? Number(meta.fulldayChange.toFixed(4))
      : previousCloseRaw !== null
        ? Number((price - previousCloseRaw).toFixed(4))
        : 0;

  const changePercent =
    typeof meta.regularMarketChangePercent === 'number' && !Number.isNaN(meta.regularMarketChangePercent)
      ? Number(meta.regularMarketChangePercent.toFixed(4))
      : typeof meta.fulldayChangePercent === 'number' && !Number.isNaN(meta.fulldayChangePercent)
        ? Number(meta.fulldayChangePercent.toFixed(4))
        : previousCloseRaw && previousCloseRaw !== 0
          ? Number((((price - previousCloseRaw) / previousCloseRaw) * 100).toFixed(4))
          : 0;

  const symbol = (meta.symbol ?? requestedTicker).toUpperCase();
  const companyName = (meta.longName ?? meta.shortName ?? symbol).trim();

  return {
    ticker: symbol,
    companyName,
    price,
    previousClose: previousCloseRaw !== null ? Number(previousCloseRaw.toFixed(4)) : null,
    change,
    changePercent,
    currency: (meta.currency ?? 'USD').toUpperCase(),
    exchange: meta.fullExchangeName ?? meta.exchangeName ?? 'Market',
    dayHigh: typeof meta.regularMarketDayHigh === 'number' ? meta.regularMarketDayHigh : null,
    dayLow: typeof meta.regularMarketDayLow === 'number' ? meta.regularMarketDayLow : null,
    fiftyTwoWeekHigh: typeof meta.fiftyTwoWeekHigh === 'number' ? meta.fiftyTwoWeekHigh : null,
    fiftyTwoWeekLow: typeof meta.fiftyTwoWeekLow === 'number' ? meta.fiftyTwoWeekLow : null,
    volume: typeof meta.regularMarketVolume === 'number' ? meta.regularMarketVolume : null,
    marketTime:
      typeof meta.regularMarketTime === 'number'
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : null,
    dataSource: 'Yahoo Finance Market API',
  };
}

interface FinnhubQuotePayload {
  c?: number;
  d?: number | null;
  dp?: number | null;
  h?: number;
  l?: number;
  pc?: number;
  t?: number;
}

interface FinnhubProfilePayload {
  name?: string;
  ticker?: string;
  exchange?: string;
  currency?: string;
}

export function parseFinnhubResponse(
  quotePayload: unknown,
  profilePayload: unknown,
  requestedTicker: string
): StockQuote {
  const q = quotePayload as FinnhubQuotePayload | null;
  const p = profilePayload as FinnhubProfilePayload | null;

  if (!q || typeof q.c !== 'number') {
    throw new ExternalStockApiError('Stock API returned an invalid quote payload.');
  }

  if (q.c === 0 && (!q.pc || q.pc === 0)) {
    throw new InvalidTickerError(requestedTicker);
  }

  const price = Number(q.c.toFixed(4));
  const previousClose = typeof q.pc === 'number' && q.pc > 0 ? Number(q.pc.toFixed(4)) : null;
  const change =
    typeof q.d === 'number'
      ? Number(q.d.toFixed(4))
      : previousClose !== null
        ? Number((price - previousClose).toFixed(4))
        : 0;
  const changePercent =
    typeof q.dp === 'number'
      ? Number(q.dp.toFixed(4))
      : previousClose && previousClose !== 0
        ? Number((((price - previousClose) / previousClose) * 100).toFixed(4))
        : 0;

  return {
    ticker: (p?.ticker ?? requestedTicker).toUpperCase(),
    companyName: (p?.name ?? requestedTicker).trim(),
    price,
    previousClose,
    change,
    changePercent,
    currency: (p?.currency ?? 'USD').toUpperCase(),
    exchange: p?.exchange ?? 'US Market',
    dayHigh: typeof q.h === 'number' && q.h > 0 ? q.h : null,
    dayLow: typeof q.l === 'number' && q.l > 0 ? q.l : null,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    volume: null,
    marketTime: typeof q.t === 'number' && q.t > 0 ? new Date(q.t * 1000).toISOString() : null,
    dataSource: 'Finnhub Market API',
  };
}

export interface GroundingChunkLike {
  web?: {
    uri?: string;
    title?: string;
  };
}

export interface GroundingMetadataLike {
  groundingChunks?: GroundingChunkLike[];
  webSearchQueries?: string[];
}

interface ModelJsonBlock {
  summary?: string;
  articles?: Array<{
    title?: string;
    source?: string;
    summary?: string;
    url?: string;
  }>;
}

function tryParseStructuredJson(text: string): ModelJsonBlock | null {
  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : text.trim();

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  try {
    const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as ModelJsonBlock;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function stripJsonCodeFence(text: string): string {
  return text.replace(/```(?:json)?[\s\S]*?```/gi, '').trim();
}

export function extractResearchOutput(
  modelText: string,
  groundingMetadata: GroundingMetadataLike | undefined,
  companyName: string,
  ticker: string,
  limit = 3
): { summary: string; articles: NewsArticle[]; searchQueries: string[] } {
  const parsedBlock = tryParseStructuredJson(modelText);
  const proseFallback = stripJsonCodeFence(modelText);

  const summary =
    typeof parsedBlock?.summary === 'string' && parsedBlock.summary.trim().length > 0
      ? parsedBlock.summary.trim()
      : proseFallback || `Latest market session data and news coverage for ${companyName} (${ticker}).`;

  const chunks = groundingMetadata?.groundingChunks ?? [];
  const validChunks: Array<{ uri: string; title: string; source: string }> = [];
  const seenUris = new Set<string>();

  for (const chunk of chunks) {
    const safeUri = sanitizeExternalUrl(chunk.web?.uri);
    if (!safeUri || seenUris.has(safeUri)) {
      continue;
    }
    seenUris.add(safeUri);
    const rawTitle = (chunk.web?.title ?? '').trim();
    const source = deriveSourceName(rawTitle, safeUri);
    validChunks.push({ uri: safeUri, title: rawTitle, source });
  }

  const modelArticles = Array.isArray(parsedBlock?.articles) ? parsedBlock.articles : [];
  const articles: NewsArticle[] = [];
  const usedChunkIndices = new Set<number>();

  for (const candidate of modelArticles) {
    if (articles.length >= limit) {
      break;
    }
    const candidateTitle = typeof candidate.title === 'string' ? candidate.title.trim() : '';
    const candidateSource = typeof candidate.source === 'string' ? candidate.source.trim() : '';
    const candidateSummary = typeof candidate.summary === 'string' ? candidate.summary.trim() : undefined;
    const candidateSafeUrl = sanitizeExternalUrl(candidate.url);

    // Match against real groundingChunks first so links are grounded and verified
    let matchedIndex = -1;
    if (candidateSafeUrl) {
      matchedIndex = validChunks.findIndex(
        (c, idx) => !usedChunkIndices.has(idx) && c.uri === candidateSafeUrl
      );
    }
    if (matchedIndex === -1 && candidateSource) {
      const normalizedSource = candidateSource.toLowerCase();
      matchedIndex = validChunks.findIndex(
        (c, idx) =>
          !usedChunkIndices.has(idx) &&
          (c.source.toLowerCase().includes(normalizedSource) ||
            normalizedSource.includes(c.source.toLowerCase()) ||
            c.title.toLowerCase().includes(normalizedSource))
      );
    }
    if (matchedIndex === -1) {
      matchedIndex = validChunks.findIndex((_, idx) => !usedChunkIndices.has(idx));
    }

    if (matchedIndex !== -1) {
      usedChunkIndices.add(matchedIndex);
      const chunk = validChunks[matchedIndex];
      const source = candidateSource || chunk.source;
      const title =
        candidateTitle ||
        (chunk.title && !chunk.title.includes('.') ? chunk.title : `${companyName} (${ticker}) market coverage via ${source}`);
      articles.push({
        title,
        source,
        url: chunk.uri,
        ...(candidateSummary ? { summary: candidateSummary } : {}),
      });
    } else if (candidateSafeUrl && candidateTitle) {
      articles.push({
        title: candidateTitle,
        source: candidateSource || deriveSourceName(undefined, candidateSafeUrl),
        url: candidateSafeUrl,
        ...(candidateSummary ? { summary: candidateSummary } : {}),
      });
    }
  }

  // Fill remaining slots up to limit from any unused grounding chunks
  for (let i = 0; i < validChunks.length && articles.length < limit; i++) {
    if (usedChunkIndices.has(i)) {
      continue;
    }
    const chunk = validChunks[i];
    const looksLikeDomainOnly = chunk.title.includes('.') && !chunk.title.includes(' ');
    const title =
      chunk.title && !looksLikeDomainOnly
        ? chunk.title
        : `${companyName} (${ticker}) recent news on ${chunk.source}`;
    articles.push({
      title,
      source: chunk.source,
      url: chunk.uri,
    });
  }

  const searchQueries = Array.isArray(groundingMetadata?.webSearchQueries)
    ? groundingMetadata.webSearchQueries.filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
    : [];

  return {
    summary,
    articles: articles.slice(0, limit),
    searchQueries,
  };
}
