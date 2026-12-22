import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import authRoutes from './routes/auth.routes';
import catalogRoutes from './routes/catalog.routes';
import bookingsRoutes from './routes/bookings.routes';
import ordersRoutes from './routes/orders.routes';
import webhooksRoutes from './routes/webhooks.routes';
import adminAuthRoutes from './routes/adminAuth.routes';
import adminRoutes from './routes/admin.routes';

function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (origin) {
    const allowedOrigins = new Set<string>();
    try {
      allowedOrigins.add(new URL(env.frontendUrl).origin);
      allowedOrigins.add(new URL(env.appUrl).origin);
    } catch {
      // Ignore invalid env URL
    }

    const isLocalDev =
      !env.isProd &&
      (origin.startsWith('http://localhost:') ||
        origin.startsWith('http://127.0.0.1:') ||
        /^https:\/\/[a-z0-9-]+\.ngrok(-free)?\.(app|dev|io)$/i.test(origin));

    if (allowedOrigins.has(origin) || isLocalDev) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, Idempotency-Key'
      );
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PATCH, PUT, DELETE, OPTIONS'
      );
    }
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      frameguard: { action: 'deny' },
    })
  );

  app.use(corsMiddleware);

  // ── Raw-body webhook route MUST be registered BEFORE express.json() ────────
  app.use(
    '/api/webhooks',
    express.raw({ type: 'application/json', limit: '256kb' }),
    webhooksRoutes
  );

  // ── Standard JSON & Cookie parsers ─────────────────────────────────────────
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  // ── Health Check ───────────────────────────────────────────────────────────
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'tp-barber-backend',
      env: env.isProd ? 'production' : 'development',
    });
  });

  // ── Modular API Routes ─────────────────────────────────────────────────────
  app.use('/api/auth', authRoutes);
  app.use('/api', catalogRoutes);
  app.use('/api', bookingsRoutes);
  app.use('/api', ordersRoutes);
  app.use('/api/admin/auth', adminAuthRoutes);
  app.use('/api/admin', adminRoutes);

  // ── 404 Fallback for Unknown API Routes ────────────────────────────────────
  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return app;
}

const app = createApp();
app.listen(env.port, '0.0.0.0', () => {
  console.log(
    `TP Barber standalone backend listening on http://localhost:${env.port}`
  );
});
