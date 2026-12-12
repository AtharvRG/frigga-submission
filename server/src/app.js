import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import serviceRoutes from './routes/serviceRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { logEvent } from './utils/logger.js';

export function createApp({ logger = process.env.NODE_ENV === 'test' ? () => {} : logEvent } = {}) {
  const app = express();
  app.locals.logger = logger;

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use(requestLogger(logger));

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/services', serviceRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/analytics', analyticsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
