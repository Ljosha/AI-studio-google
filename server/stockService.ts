import {
  FunctionDeclaration,
  GoogleGenAI,
  Type,
  type Content,
  type GenerateContentResponse,
} from '@google/genai';
import type { StockQuote, StockResearchResult } from '../src/shared/types.ts';
import {
  ExternalStockApiError,
  InvalidTickerError,
  extractResearchOutput,
  normalizeTicker,
  parseFinnhubResponse,
  parseYahooChartResponse,
} from './stockUtils.ts';

export class GeminiServiceError extends Error {
  status: number;
  code: 'QUOTA_EXCEEDED' | 'CONFIG_ERROR' | 'AI_UNAVAILABLE' | 'AI_ERROR';

  constructor(
    message: string,
    status: number,
    code: 'QUOTA_EXCEEDED' | 'CONFIG_ERROR' | 'AI_UNAVAILABLE' | 'AI_ERROR'
  ) {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
    this.code = code;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      500,
      'CONFIG_ERROR'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const getStockPriceDeclaration: FunctionDeclaration = {
  name: 'get_stock_price',
  description:
    'Fetches real-time stock quote data from an external market API for a given stock ticker symbol, including latest price, company name, price change, percent change, currency, and exchange.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      ticker: {
        type: Type.STRING,
        description: 'The stock ticker symbol, such as AAPL, NVDA, MSFT, or TSLA.',
      },
    },
    required: ['ticker'],
  },
};

export async function getStockPrice(rawTicker: string): Promise<StockQuote> {
  const normalized = normalizeTicker(rawTicker);
  if (!normalized.ok) {
    throw new InvalidTickerError(rawTicker, normalized.error);
  }
  const ticker = normalized.ticker;

  const stockApiKey = process.env.STOCK_API_KEY?.trim();
  if (stockApiKey && stockApiKey !== 'MY_STOCK_API_KEY') {
    return fetchFromFinnhub(ticker, stockApiKey);
  }

  return fetchFromYahooFinance(ticker);
}

async function fetchFromFinnhub(ticker: string, apiKey: string): Promise<StockQuote> {
  const headers = {
    'X-Finnhub-Token': apiKey,
    Accept: 'application/json',
  };

  let quoteRes: Response;
  let profileRes: Response;
  try {
    [quoteRes, profileRes] = await Promise.all([
      fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(ticker)}`, {
        headers,
        signal: AbortSignal.timeout(8000),
      }),
      fetch(`https://finnhub.io/api/v1/stock/profile2?symbol=${encodeURIComponent(ticker)}`, {
        headers,
        signal: AbortSignal.timeout(8000),
      }),
    ]);
  } catch {
    throw new ExternalStockApiError(
      'Unable to reach the external stock quote service. Please try again shortly.'
    );
  }

  if (quoteRes.status === 401 || quoteRes.status === 403) {
    throw new ExternalStockApiError(
      'External stock API rejected the configured STOCK_API_KEY.'
    );
  }
  if (quoteRes.status === 429) {
    throw new ExternalStockApiError(
      'Stock market API rate limit reached. Please wait a moment and try again.'
    );
  }
  if (!quoteRes.ok) {
    throw new ExternalStockApiError(
      `External stock API returned status ${quoteRes.status}.`
    );
  }

  const quotePayload = await quoteRes.json();
  const profilePayload = profileRes.ok ? await profileRes.json() : null;
  return parseFinnhubResponse(quotePayload, profilePayload, ticker);
}

async function fetchFromYahooFinance(ticker: string): Promise<StockQuote> {
  const endpoint = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    ticker
  )}?interval=1d&range=1d`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ExternalStockApiError(
      'Unable to reach the live market data API. Please check your connection and try again.'
    );
  }

  if (response.status === 404) {
    throw new InvalidTickerError(ticker);
  }
  if (response.status === 429) {
    throw new ExternalStockApiError(
      'Market data API rate limit reached. Please wait a moment and try again.'
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ExternalStockApiError('Market data API returned an unreadable response.');
  }

  if (!response.ok) {
    const parsedAttempt = payload as { chart?: { error?: unknown } } | null;
    if (parsedAttempt?.chart?.error) {
      throw new InvalidTickerError(ticker);
    }
    throw new ExternalStockApiError(
      `Market data API returned status ${response.status}.`
    );
  }

  return parseYahooChartResponse(payload, ticker);
}

function classifyGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) {
    return err;
  }

  const status =
    typeof (err as { status?: unknown })?.status === 'number'
      ? (err as { status: number }).status
      : 502;
  const message = err instanceof Error ? err.message : String(err);

  if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
    return new GeminiServiceError(
      'Google Search Grounding quota exceeded for the current Gemini API key. Please check your plan or select a billing-enabled API key in Settings > Secrets.',
      429,
      'QUOTA_EXCEEDED'
    );
  }

  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    message.includes('API_KEY_INVALID') ||
    message.includes('PERMISSION_DENIED')
  ) {
    return new GeminiServiceError(
      'The configured Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      403,
      'CONFIG_ERROR'
    );
  }

  if (status === 503 || message.includes('UNAVAILABLE')) {
    return new GeminiServiceError(
      'The AI research model is experiencing temporary high demand. Please try again in a few moments.',
      503,
      'AI_UNAVAILABLE'
    );
  }

  return new GeminiServiceError(
    'Unable to complete stock research right now. Please try again in a moment.',
    502,
    'AI_ERROR'
  );
}

async function generateWithTransientRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
): Promise<GenerateContentResponse> {
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      lastError = err;
      const status = (err as { status?: unknown })?.status;
      if (status === 503 && attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
        continue;
      }
      throw classifyGeminiError(err);
    }
  }

  throw classifyGeminiError(lastError);
}

export async function researchStockWithGemini(
  rawTicker: string
): Promise<StockResearchResult> {
  const normalized = normalizeTicker(rawTicker);
  if (!normalized.ok) {
    throw new InvalidTickerError(rawTicker, normalized.error);
  }
  const ticker = normalized.ticker;

  const ai = getGeminiClient();
  const tools = [
    { googleSearch: {} },
    { functionDeclarations: [getStockPriceDeclaration] },
  ];
  const toolConfig = { includeServerSideToolInvocations: true };

  const systemInstruction = [
    'You are an institutional equity research assistant.',
    'Workflow rules:',
    '1. First call the custom function `get_stock_price` with the requested `ticker` to obtain live quote data (company name, price, change). Never guess or invent prices.',
    '2. After receiving the `get_stock_price` result, use Google Search to find 3 recent, reputable financial news articles specifically about that company and its stock ticker.',
    '3. In your final response, output a single valid JSON block (wrapped in ```json ... ```) with:',
    '   - "summary": 2-3 concise, factual sentences summarizing the current price movement and the key themes from recent news.',
    '   - "articles": an array of exactly 3 objects, each containing "title" (exact article headline), "source" (publisher name such as Reuters, CNBC, Bloomberg, Yahoo Finance, WSJ), and "summary" (one concise sentence describing the article).',
  ].join('\n');

  const userPrompt = `Look up the current stock quote for ticker ${ticker} using get_stock_price, then use Google Search to find 3 recent related news articles about the company and its stock.`;

  const contents: Content[] = [
    {
      role: 'user',
      parts: [{ text: userPrompt }],
    },
  ];

  let verifiedQuote: StockQuote | null = null;
  let finalResponseText = '';
  let finalGroundingMetadata:
    | {
        groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
        webSearchQueries?: string[];
      }
    | undefined;

  const maxTurns = 4;
  for (let turn = 0; turn < maxTurns; turn++) {
    const response = await generateWithTransientRetry(ai, {
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        tools,
        toolConfig,
      },
    });

    const candidateContent = response.candidates?.[0]?.content;
    const functionCalls = response.functionCalls;

    if (functionCalls && functionCalls.length > 0 && candidateContent) {
      contents.push(candidateContent);

      const responseParts = [];
      for (const call of functionCalls) {
        if (call.name === 'get_stock_price') {
          const requestedArgTicker =
            typeof call.args?.ticker === 'string' ? call.args.ticker : ticker;
          const quote = await getStockPrice(requestedArgTicker);
          verifiedQuote = quote;
          responseParts.push({
            functionResponse: {
              id: call.id,
              name: call.name,
              response: { quote },
            },
          });
        } else {
          responseParts.push({
            functionResponse: {
              id: call.id,
              name: call.name ?? 'unknown',
              response: { error: `Unsupported function: ${call.name}` },
            },
          });
        }
      }

      contents.push({
        role: 'user',
        parts: responseParts,
      });
      continue;
    }

    finalResponseText = response.text ?? '';
    finalGroundingMetadata = response.candidates?.[0]?.groundingMetadata;
    break;
  }

  if (!verifiedQuote) {
    verifiedQuote = await getStockPrice(ticker);
  }

  const extracted = extractResearchOutput(
    finalResponseText,
    finalGroundingMetadata,
    verifiedQuote.companyName,
    verifiedQuote.ticker,
    3
  );

  return {
    quote: verifiedQuote,
    summary: extracted.summary,
    articles: extracted.articles,
    searchQueries: extracted.searchQueries,
    fetchedAt: new Date().toISOString(),
  };
}
