import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFound } from './middleware/error.js';
import { PUBLIC_PRODUCTS_DIR } from './middleware/upload.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin/index.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1); // behind a reverse proxy in production (needed for correct rate limiting)
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.clientUrl.split(','), credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (env.nodeEnv !== 'test') app.use(morgan(env.isProd ? 'combined' : 'dev'));
  app.use('/api', apiLimiter);

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  // Only product images are public. Customer logos live in a private folder.
  app.use('/uploads/products', express.static(PUBLIC_PRODUCTS_DIR, { maxAge: '7d' }));
  app.use('/api', publicRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
