import dietRoutes from './routes/dietRoutes.js';
import express from 'express';
import trainingRoutes from './routes/freeTraining.js';
import helmet from 'helmet';
import cors from 'cors';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import mongoose from 'mongoose';
import { timingSafeEqual } from 'node:crypto';
import { createEmailService } from './services/email.js';
import { createMediaService } from './services/cloudinary.js';
import { runReminders } from './services/reminders.js';
import { APP_TIMEZONE, formatTime12Hour, localTime } from './utils/dates.js';
import { resolveEmailAppUrl } from './config/env.js';
import { csrfProtection, isOriginAllowed, requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { personalRecords } from './routes/personalRecords.js';
import adminRoutes from './routes/adminRoutes.js';
import toolsRoutes from './routes/toolsRoutes.js';


export function createApp(config, overrides = {}) {
  const email = overrides.email || createEmailService(config.smtp);
  const media = overrides.media || createMediaService(config.cloudinary);
  const store =
    overrides.store ||
    MongoStore.create({
      client: mongoose.connection.getClient(),
      collectionName: 'sessions',
      ttl: 7 * 86400
    });
  store.on('error', () => console.error('Session database operation failed.'));
  const deps = { config, email, media };
  const isHttpsClient = config.clientUrl.startsWith('https://');
  const useSecureCookie = config.nodeEnv === 'production' && isHttpsClient;
  const app = express();
  app.disable('x-powered-by');
  // Trust loopback proxy in dev (Vite /api proxy) and a single reverse proxy in production.
  app.set('trust proxy', config.nodeEnv === 'production' ? 1 : 'loopback');
  app.use(
    helmet({
      contentSecurityPolicy:
        config.nodeEnv === 'production'
          ? {
              directives: {
                mediaSrc: ["'self'", 'https://wger.de'],
                imgSrc: ['https://wger.de', "'self'", 'data:', 'blob:'],
                styleSrc: ["'self'", "'unsafe-inline'"],
                ...(isHttpsClient ? {} : { upgradeInsecureRequests: null })
              }
            }
          : false,
      crossOriginResourcePolicy: {
        policy: config.nodeEnv === 'production' ? 'same-origin' : 'cross-origin'
      }
    })
  );
  app.use(
    cors({
      origin: (origin, callback) =>
        callback(null, isOriginAllowed(origin, config.clientUrl, config.nodeEnv, config.port)),
      credentials: true
    })
  );
  app.use(express.json({ limit: '150kb' }));
  app.use(
    '/api',
    rateLimit({
      windowMs: 60000,
      limit: config.nodeEnv === 'test' ? 2000 : 300,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { message: 'Too many requests. Please wait a minute.' }
    })
  );
  app.get('/api/health', (req, res) =>
    res
      .status(mongoose.connection.readyState === 1 ? 200 : 503)
      .json({ status: mongoose.connection.readyState === 1 ? 'ok' : 'unavailable' })
  );
  app.get('/api/cron/reminders', async (req, res, next) => {
    const secret = (process.env.CRON_SECRET || '').trim();
    const authorization = req.get('authorization') || '';
    const provided = authorization.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || '';
    const expectedBytes = Buffer.from(secret);
    const providedBytes = Buffer.from(provided);
    if (expectedBytes.length < 32)
      return res.status(503).json({ message: 'Cron is not configured.' });
    if (
      expectedBytes.length !== providedBytes.length ||
      !timingSafeEqual(expectedBytes, providedBytes)
    ) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }
    try {
      const now = new Date();
      const appUrl = resolveEmailAppUrl(config.clientUrl);
      const result = await runReminders(email, now, appUrl);
      return res.json({
        status: 'ok',
        timezone: APP_TIMEZONE,
        time: formatTime12Hour(localTime(APP_TIMEZONE, now)),
        appUrl,
        ...result
      });
    } catch (error) {
      return next(error);
    }
  });
  app.use(
    '/api',
    session({
      name: 'corex.sid',
      secret: config.sessionSecret,
      store,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: useSecureCookie,
        maxAge: 7 * 86400000
      }
    })
  );
  app.use(
    '/api',
    (req, res, next) => {
      res.set('Cache-Control', 'no-store');
      next();
    },
    csrfProtection(config.clientUrl, config.nodeEnv, config.port)
  );
  app.use('/api/auth', authRoutes(deps));
  app.use('/api', requireAuth);
  app.use('/api', (req, res, next) => {
    if (req.user.mustChangePassword &&
        !(req.path === '/users/me/password' && req.method === 'PATCH')) {
      return res.status(403).json({ message: 'Set your personal password first.' });
    }
    next();
  });
  app.use('/api/admin', adminRoutes(deps));
  for (const key of ['community', 'reports']) {
    app.use('/api/' + key, (req, res, next) => {
      if (req.user.role !== 'admin' && req.user.permissions?.[key] === false)
        return res.status(403).json({ message: 'Your administrator has disabled access to this section.' });
      next();
    });
  }
  app.use('/api/diet-guide', dietRoutes());
  app.use('/api/training', trainingRoutes());
  app.use('/api/users', userRoutes(deps));
  app.use('/api', personalRecords(deps));
  app.use('/api', toolsRoutes(deps));
  app.use('/api', (req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
  const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
  if (!process.env.VERCEL && existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use(errorHandler);
  return { app, email, media, store };
}
