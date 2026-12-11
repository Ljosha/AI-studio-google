import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GeminiServiceError,
  researchStockWithGemini,
} from './server/stockService.ts';
import {
  ExternalStockApiError,
  InvalidTickerError,
  normalizeTicker,
} from './server/stockUtils.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/research', async (req, res) => {
    const rawTicker = req.body?.ticker;
    const validation = normalizeTicker(rawTicker);

    if (!validation.ok) {
      res.status(400).json({
        error: validation.error,
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    try {
      const result = await researchStockWithGemini(validation.ticker);
      res.json(result);
    } catch (err) {
      if (err instanceof InvalidTickerError) {
        res.status(404).json({
          error: err.message,
          code: 'INVALID_TICKER',
        });
        return;
      }

      if (err instanceof ExternalStockApiError) {
        res.status(502).json({
          error: err.message,
          code: 'STOCK_API_ERROR',
        });
        return;
      }

      if (err instanceof GeminiServiceError) {
        res.status(err.status).json({
          error: err.message,
          code: err.code,
        });
        return;
      }

      console.error('Stock research error:', err);
      res.status(502).json({
        error: 'Unable to complete stock research right now. Please try again in a moment.',
        code: 'AI_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
