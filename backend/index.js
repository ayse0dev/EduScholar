
const path = require('path');
const fs = require('fs');
const dns = require('dns');
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}
const envLocalPath = path.join(__dirname, '../.env.local');
if (fs.existsSync(envLocalPath)) {
  require('dotenv').config({ path: envLocalPath });
}
require('dotenv').config();
if (String(process.env.LOCAL_ONLY || '').toLowerCase() === 'true') {
  const localEnv = require('dotenv').parse(fs.readFileSync(path.join(__dirname, '.env')));
  process.env.DATABASE_URL = localEnv.DATABASE_URL || `postgresql://localhost:5432/${localEnv.DB_NAME || 'eduscholar'}`;
  delete process.env.RAILWAY_DATABASE_URL;
  delete process.env.DATABASE_URL_UNPOOLED;
}
const http = require('http');
const express = require('express');
const compression = require('compression');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const { initDb, checkDatabase } = require('./config/db');
const { initSocketServer } = require('./realtime/socketServer');
const { initPgListener } = require('./realtime/pgListener');
const openapiSpec = require('./docs/openapi.json');

const app = express();
app.use(compression());
app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-eval'", "'unsafe-inline'"],
        scriptSrcElem: ["'self'", "'unsafe-eval'", "'unsafe-inline'"],
        scriptSrcAttr: ["'self'", "'unsafe-eval'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        mediaSrc: ["'self'", 'data:', 'blob:', 'https:'],
        frameSrc: ["'self'", 'https:'],
        manifestSrc: ["'self'"],
        connectSrc: [
          "'self'",
          'https://eduscholar.up.railway.app',
          'wss://eduscholar.up.railway.app',
          'https://eduscholar-6d8o.onrender.com',
          'wss://eduscholar-6d8o.onrender.com',
          'https://*.vercel.app',
          'wss://*.vercel.app',
          'http://localhost:5000',
          'ws://localhost:5000',
          'http://localhost:5173',
          'ws://localhost:5173',
        ],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);
const server = http.createServer(app);
const port = process.env.PORT || 5000;
const host = '0.0.0.0';

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim())
  : [
      'https://eduscholar.up.railway.app',
      'https://eduscholar-6d8o.onrender.com',
      'http://localhost:5173',
      'http://localhost:3000',
      'http://localhost:5000',
      'http://127.0.0.1:5173',
    ];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        allowedOrigins.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
        origin.endsWith('.railway.app') ||
        origin.endsWith('.vercel.app') ||
        origin.endsWith('.onrender.com')
      ) {
        return callback(null, origin);
      }
      return callback(null, origin);
    },
    credentials: true,
  })
);
app.use('/api/documents/verify', express.json({ limit: '15mb' }));
// Vault uploads and resubmissions carry the file as base64 in the JSON body.
app.use('/api/documents', express.json({ limit: '15mb' }));
app.use('/api/applications', express.json({ limit: '40mb' }));
app.use('/api/newsroom', express.json({ limit: '10mb' }));
app.use(express.json());

app.use(async (req, res, next) => {
  try {
    await initDb();
  } catch (_) {}
  next();
});

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const { generalLimiter } = require('./middleware/rateLimiter');
app.use('/api', generalLimiter);


app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));


const authRoutes = require('./routes/auth');
const opportunityRoutes = require('./routes/opportunities');
const scholarshipRoutes = require('./routes/scholarships');
const bursaryRoutes = require('./routes/bursaries');
const applicationRoutes = require('./routes/applications');
const documentRoutes = require('./routes/documents');
const notificationRoutes = require('./routes/notifications');
const partnerRoutes = require('./routes/partners');
const reportRoutes = require('./routes/reports');
const distributionRoutes = require('./routes/distributions');
const registryRoutes = require('./routes/registry');
const adminRoutes = require('./routes/admin');
const qcidRoutes = require('./routes/qcid');
const schoolSyncRoutes = require('./routes/schoolSync');
const fundRoutes = require('./routes/funds');
const disbursementRoutes = require('./routes/disbursements');
const communicationRoutes = require('./routes/communication');
const calendarRoutes = require('./routes/calendar');
const ticketRoutes = require('./routes/tickets');
const portalSettingsRoutes = require('./routes/portalSettings');
const liveChatRoutes = require('./routes/liveChat');
const workStudyRoutes = require('./routes/workStudy');
const interopRoutes = require('./routes/interop');
const assistantRoutes = require('./routes/assistant');

app.use('/api/auth', authRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/scholarships', scholarshipRoutes);
app.use('/api/bursaries', bursaryRoutes);
app.use('/api/work-study', workStudyRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/distributions', distributionRoutes);
app.use('/api/registry', registryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff-dashboard', require('./routes/staffDashboard'));
app.use('/api/my-dashboard', require('./routes/studentDashboard'));
app.use('/api/mobile-app', require('./routes/mobileApp'));
app.use('/api/qcid', qcidRoutes);
app.use('/api/schools-sync', schoolSyncRoutes);
app.use('/api/funds', fundRoutes);
app.use('/api/disbursements', disbursementRoutes);
app.use('/api/communication', communicationRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/portal-settings', portalSettingsRoutes);
app.use('/api/live-chat', liveChatRoutes);
app.use('/api/interop', interopRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/wallets', require('./routes/wallets'));
app.use('/api/newsroom', require('./routes/newsroom'));

app.get(['/api/health', '/health'], async (req, res) => {
  const db = await checkDatabase();
  const { ok, ...database } = db;
  res.set('Cache-Control', 'no-store');
  res.status(ok ? 200 : 503).json({
    status: ok ? 'online' : 'database unavailable',
    system: 'EduScholar Quezon City Scholarship Management System',
    version: '2.0.0',
    database,
    timestamp: new Date().toISOString(),
  });
});

const frontendDist = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(frontendDist)) {
  console.log('[EduScholar Server] Serving frontend production bundle from frontend/dist');
  app.use(
    express.static(frontendDist, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
      },
    })
  );
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/api-docs') && !req.path.startsWith('/ws')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      return res.sendFile(path.join(frontendDist, 'index.html'));
    }
    next();
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      status: 'online',
      system: 'EduScholar Quezon City Scholarship Management System API',
      version: '2.0.0',
      database: 'PostgreSQL Connected',
      endpoints: {
        docs: '/api-docs',
        auth: '/api/auth',
        scholarships: '/api/scholarships',
        applications: '/api/applications',
        partners: '/api/partners',
        reports: '/api/reports/monitoring',
        distributions: '/api/distributions',
        registry: '/api/registry',
        admin: '/api/admin/stats',
      },
    });
  });
}



const { startAutoSync, getSyncStatus, triggerSyncNow } = require('./services/autoSyncService');

const syncAuth = require('./middleware/auth');

app.get('/api/sync/status', syncAuth, syncAuth.requireRole(syncAuth.ROLES.ADMINS), (req, res) => {
  res.json(getSyncStatus());
});

// The browser asks for a sync when it comes back online. It needs a signed-in user,
// and repeated requests within 30 seconds are ignored so it cannot be used to load the database.
const SYNC_TRIGGER_GAP_MS = 30 * 1000;
let lastSyncTriggerAt = 0;
app.post('/api/sync/trigger', syncAuth, (req, res) => {
  const now = Date.now();
  if (now - lastSyncTriggerAt < SYNC_TRIGGER_GAP_MS) {
    return res.status(202).json({ message: 'A sync was requested recently; it will run on schedule.' });
  }
  lastSyncTriggerAt = now;
  triggerSyncNow();
  res.json({ message: 'Sync cycle triggered in background' });
});

if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  try {
    initSocketServer(server);
    server.listen(port, host, () => {
      console.log(`[EduScholar Server] HTTP listening on port ${port} (0.0.0.0:${port})`);
      console.log(`[EduScholar Realtime] WebSocket listening on ws://0.0.0.0:${port}/ws`);
      console.log(`[EduScholar Docs] Swagger OpenAPI available at http://0.0.0.0:${port}/api-docs`);
    });
  } catch (err) {
    console.warn('[EduScholar Server] Server listen skipped or failed:', err.message);
  }

  (async function initBackgroundServices() {
    try {
      await initDb();
      await initPgListener();
      console.log('[EduScholar Server] Database and realtime listener ready.');
      startAutoSync(12);
    } catch (error) {
      console.warn('[EduScholar Server] Background services warning:', error.message);
    }
  })();
}

module.exports = app;
