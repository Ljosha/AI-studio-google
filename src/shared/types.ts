export interface StockQuote {
  ticker: string;
  companyName: string;
  price: number;
  previousClose: number | null;
  change: number;
  changePercent: number;
  currency: string;
  exchange: string;
  dayHigh: number | null;
  dayLow: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  volume: number | null;
  marketTime: string | null;
  dataSource: string;
}

export interface NewsArticle {
  title: string;
  source: string;
  url: string;
  summary?: string;
}

export interface StockResearchResult {
  quote: StockQuote;
  summary: string;
  articles: NewsArticle[];
  searchQueries: string[];
  fetchedAt: string;
}

export interface StockResearchError {
  error: string;
  code?:
    | 'VALIDATION_ERROR'
    | 'INVALID_TICKER'
    | 'STOCK_API_ERROR'
    | 'AI_ERROR'
    | 'QUOTA_EXCEEDED'
    | 'AI_UNAVAILABLE'
    | 'CONFIG_ERROR';
}
