import { stockRoutes } from './modules/stock/routes.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import swaggerUi from 'swagger-ui-express';
import { logger } from './config/logger.js';
import { AppError } from './utils/errors.js';
import { identityRoutes } from './modules/identity/identity.routes.js';
import { organizationRoutes } from './modules/organization/organization.routes.js';
import { openapi } from './docs/openapi.js';
export function createApp(config) {
  const app = express();
  app.disable('x-powered-by');
  const origins = config.ALLOWED_ORIGINS.split(',').map((v) => v.trim());
  app.use(helmet());
  app.use(cors({ origin: origins, credentials: true }));
  app.use(pinoHttp({ logger, autoLogging: config.NODE_ENV !== 'test' }));
  app.use(
    rateLimit({
      windowMs: 60000,
      limit: 200,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: {
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again shortly.',
        },
      },
    }),
  );
  app.use(express.json({ limit: '32kb' }));
  app.use(cookieParser());
  app.use((req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      if (req.headers.origin && !origins.includes(req.headers.origin))
        return next(
          new AppError(403, 'INVALID_ORIGIN', 'Request origin is not allowed'),
        );
      if (req.headers['sec-fetch-site'] === 'cross-site')
        return next(
          new AppError(
            403,
            'INVALID_ORIGIN',
            'Cross-site mutations are not allowed',
          ),
        );
      if (!req.is('application/json'))
        return next(new AppError(415, 'JSON_REQUIRED', 'Use application/json'));
    }
    next();
  });
  app.get('/api/v1/health', (_req, res) =>
    res.json({ data: { status: 'ok', service: 'bevflow-api' } }),
  );
  app.get('/api/v1/ready', (_req, res) =>
    res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
      data: {
        database:
          mongoose.connection.readyState === 1 ? 'connected' : 'unavailable',
      },
    }),
  );
  app.use('/api/v1/auth', identityRoutes(config));
  app.get('/api/v1/openapi.json', (_req, res) => res.json(openapi));
  app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openapi));
  app.use('/api/v1', stockRoutes(config));
  app.use('/api/v1', organizationRoutes(config));
  app.use((_req, _res, next) =>
    next(new AppError(404, 'NOT_FOUND', 'Endpoint not found')),
  );
  const errors = (error, _req, res, _next) => {
    void _next;
    if (error instanceof ZodError)
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Check the submitted fields',
          details: error.issues.map((i) => ({
            path: i.path,
            message: i.message,
          })),
        },
      });
    if (error instanceof AppError)
      return res
        .status(error.status)
        .json({ error: { code: error.code, message: error.message } });
    if (error?.code === 11000)
      return res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'A record with this unique value already exists',
        },
      });
    if (error?.type === 'entity.parse.failed')
      return res.status(400).json({
        error: { code: 'INVALID_JSON', message: 'Invalid JSON body' },
      });
    if (error?.type === 'entity.too.large')
      return res.status(413).json({
        error: { code: 'BODY_TOO_LARGE', message: 'Request is too large' },
      });
    logger.error({ name: error?.name }, 'Unhandled request error');
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  };
  app.use(errors);
  return app;
}
