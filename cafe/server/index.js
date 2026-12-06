const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');

const app = express();
app.set('trust proxy', 1); // Trust Nginx X-Forwarded-For to accurately identify client IPs
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/r-sports-cafe';

// ─── Security Headers (Helmet) ────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // Allowed for cross-origin assets/video playback
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));

// ─── Rate Limiting (Brute-Force & DoS Protection) ────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5000, // Generous limit per individual IP
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.originalUrl?.includes('/api/admin'), // Authenticated admin calls have their own auth
  message: {
    success: false,
    error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests, please try again later.' },
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 login attempts per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'TOO_MANY_LOGIN_ATTEMPTS', message: 'Too many login attempts. Please try again after 15 minutes.' },
  },
});

app.use('/api/', apiLimiter);
app.use('/api/admin/login', authLimiter);

// ─── Middleware & Request Limits ──────────────────────────────────────────────
// Allow both the customer app and admin dashboard origins
const allowedOrigins = process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map(s => s.trim()) : true;
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins === true || allowedOrigins.includes(origin) || (process.env.NODE_ENV !== 'production' && (origin.includes('localhost') || origin.includes('127.0.0.1')))) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true, // Required for HttpOnly cookie exchange
}));
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));
app.use(cookieParser());

// Serve uploaded files (event photos, etc.)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const seedData = require('./utils/seedData');

// ─── Database ──────────────────────────────────────────────────────────────────
mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB Connected');
    // Register all models after DB is ready
    require('./models/index');
    // Seed default areas, tables, business hours, settings if DB is empty
    await seedData();
  })
  .catch(err => console.error('❌ MongoDB Error:', err));

// ─── Health Check for Keep-Alive & Monitoring (UptimeRobot / Render) ─────────
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: Math.floor(process.uptime()), timestamp: new Date().toISOString() });
});

// ─── Routes ───────────────────────────────────────────────────────────────────
const publicRoutes = require('./routes/publicRoutes');
const adminRoutes = require('./routes/adminRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);

// ─── Global Error Handler (must be last) ──────────────────────────────────────
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
