import test from 'node:test';
import assert from 'node:assert/strict';
import {
  InvalidTickerError,
  deriveSourceName,
  extractResearchOutput,
  normalizeTicker,
  parseFinnhubResponse,
  parseYahooChartResponse,
  sanitizeExternalUrl,
} from './stockUtils.ts';

test('normalizeTicker validates and uppercases valid tickers', () => {
  assert.deepEqual(normalizeTicker(' aapl '), { ok: true, ticker: 'AAPL' });
  assert.deepEqual(normalizeTicker('brk.b'), { ok: true, ticker: 'BRK.B' });
  assert.deepEqual(normalizeTicker('^GSPC'), { ok: true, ticker: '^GSPC' });
});

test('normalizeTicker rejects empty or malformed tickers', () => {
  assert.equal(normalizeTicker('').ok, false);
  assert.equal(normalizeTicker('   ').ok, false);
  assert.equal(normalizeTicker('AAPL;DROP').ok, false);
  assert.equal(normalizeTicker('TOO LONG TICKER').ok, false);
});

test('sanitizeExternalUrl blocks dangerous schemes and preserves http/https', () => {
  assert.equal(sanitizeExternalUrl('https://reuters.com/markets/aapl'), 'https://reuters.com/markets/aapl');
  assert.equal(sanitizeExternalUrl('http://example.com/news'), 'http://example.com/news');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<script>'), null);
  assert.equal(sanitizeExternalUrl('not-a-url'), null);
});

test('parseYahooChartResponse extracts live quote fields and movement', () => {
  const quote = parseYahooChartResponse(
    {
      chart: {
        result: [
          {
            meta: {
              symbol: 'AAPL',
              longName: 'Apple Inc.',
              currency: 'USD',
              fullExchangeName: 'NasdaqGS',
              regularMarketPrice: 225.5,
              chartPreviousClose: 220.0,
              regularMarketDayHigh: 227.0,
              regularMarketDayLow: 221.2,
              fiftyTwoWeekHigh: 240.0,
              fiftyTwoWeekLow: 165.0,
              regularMarketVolume: 42000000,
              regularMarketTime: 1733932800,
            },
          },
        ],
        error: null,
      },
    },
    'AAPL'
  );

  assert.equal(quote.ticker, 'AAPL');
  assert.equal(quote.companyName, 'Apple Inc.');
  assert.equal(quote.price, 225.5);
  assert.equal(quote.previousClose, 220);
  assert.equal(quote.change, 5.5);
  assert.equal(quote.changePercent, 2.5);
  assert.equal(quote.exchange, 'NasdaqGS');
});

test('parseYahooChartResponse throws InvalidTickerError on chart error', () => {
  assert.throws(
    () =>
      parseYahooChartResponse(
        {
          chart: {
            result: null,
            error: { code: 'Not Found', description: 'No data found' },
          },
        },
        'BADTICKER'
      ),
    InvalidTickerError
  );
});

test('parseFinnhubResponse handles valid quote and zero-price invalid ticker', () => {
  const valid = parseFinnhubResponse(
    { c: 135.2, d: -1.8, dp: -1.31, h: 138.0, l: 134.5, pc: 137.0, t: 1733932800 },
    { name: 'NVIDIA Corp', ticker: 'NVDA', exchange: 'NASDAQ', currency: 'USD' },
    'NVDA'
  );
  assert.equal(valid.companyName, 'NVIDIA Corp');
  assert.equal(valid.change, -1.8);

  assert.throws(
    () => parseFinnhubResponse({ c: 0, pc: 0 }, {}, 'INVALID'),
    InvalidTickerError
  );
});

test('deriveSourceName maps known domains and cleans unknown hostnames', () => {
  assert.equal(deriveSourceName('finance.yahoo.com', 'https://vertexaisearch.cloud.google.com/123'), 'Yahoo Finance');
  assert.equal(deriveSourceName('reuters.com', 'https://vertexaisearch.cloud.google.com/456'), 'Reuters');
  assert.equal(deriveSourceName(undefined, 'https://www.bloomberg.com/news/1'), 'Bloomberg');
});

test('extractResearchOutput pairs model articles with grounded chunks up to 3 articles', () => {
  const modelText = `\`\`\`json
{
  "summary": "Apple shares rose slightly ahead of quarterly supply chain updates.",
  "articles": [
    {
      "title": "Apple Expands Services Margin Outlook",
      "source": "Reuters",
      "summary": "Analysts highlight recurring services momentum."
    },
    {
      "title": "iPhone Demand Holds Steady in Q4",
      "source": "CNBC",
      "summary": "Channel checks show resilient flagship demand."
    },
    {
      "title": "Apple Silicon Roadmap Draws Institutional Interest",
      "source": "Yahoo Finance",
      "summary": "New custom silicon milestones outlined."
    },
    {
      "title": "Extra Fourth Article Should Be Trimmed",
      "source": "Bloomberg"
    }
  ]
}
\`\`\``;

  const output = extractResearchOutput(
    modelText,
    {
      groundingChunks: [
        { web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/1', title: 'reuters.com' } },
        { web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/2', title: 'cnbc.com' } },
        { web: { uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/3', title: 'finance.yahoo.com' } },
      ],
      webSearchQueries: ['AAPL Apple Inc recent stock news'],
    },
    'Apple Inc.',
    'AAPL',
    3
  );

  assert.equal(output.summary, 'Apple shares rose slightly ahead of quarterly supply chain updates.');
  assert.equal(output.articles.length, 3);
  assert.equal(output.articles[0].source, 'Reuters');
  assert.equal(output.articles[0].url, 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/1');
  assert.equal(output.articles[2].source, 'Yahoo Finance');
  assert.deepEqual(output.searchQueries, ['AAPL Apple Inc recent stock news']);
});
