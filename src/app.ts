import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { logger } from './config/logger';
import { swaggerSpec } from './config/swagger';
import { isDatabaseReady } from './database/connection';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestIdMiddleware } from './middleware/requestId';
import adminRoutes from './modules/admin/admin.routes';
import attendanceRoutes from './modules/attendance/attendance.routes';
import authRoutes from './modules/auth/auth.routes';
import bookingsRoutes from './modules/bookings/bookings.routes';
import eventsRoutes from './modules/events/events.routes';
import usersRoutes from './modules/users/users.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);

  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId ?? 'unknown',
      serializers: {
        req: (req) => ({ method: req.method, url: req.url }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
      autoLogging: {
        ignore: (req) => req.method === 'OPTIONS',
      },
      customProps: (req) => ({
        requestId: req.requestId,
        correlationId: req.correlationId,
      }),
    }),
  );

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  if (env.NODE_ENV !== 'test') {
    app.use(
      '/api',
      rateLimit({
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        max: env.RATE_LIMIT_MAX,
        standardHeaders: true,
        legacyHeaders: false,
        message: {
          success: false,
          error: {
            code: 'TOO_MANY_REQUESTS',
            message: 'Too many requests, please try again later',
          },
        },
      }),
    );
  }

  /**
   * @openapi
   * /health/live:
   *   get:
   *     tags: [Health]
   *     summary: Liveness probe
   *     responses:
   *       200:
   *         description: Process is alive
   */
  app.get('/health/live', (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
    });
  });

  /**
   * @openapi
   * /health/ready:
   *   get:
   *     tags: [Health]
   *     summary: Readiness probe (checks MongoDB connection)
   *     responses:
   *       200:
   *         description: Service is ready
   *       503:
   *         description: Service is not ready
   */
  app.get('/health/ready', (_req, res) => {
    const dbReady = isDatabaseReady();
    res.status(dbReady ? 200 : 503).json({
      success: dbReady,
      data: {
        status: dbReady ? 'ready' : 'not_ready',
        database: dbReady ? 'connected' : 'disconnected',
      },
    });
  });

  app.get('/api/docs.json', (_req, res) => {
    res.json(swaggerSpec);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/events', eventsRoutes);
  app.use('/api/v1/bookings', bookingsRoutes);
  app.use('/api/v1/attendance', attendanceRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
