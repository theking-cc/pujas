const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
require('dotenv').config();

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 3001;

// ===== MIDDLEWARES GLOBALES =====

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));

// Body parser
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Logger
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutos
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Demasiadas solicitudes desde esta IP, intenta más tarde.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// ===== HEALTH CHECK =====
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ===== RUTAS PÚBLICAS (SIN AUTENTICACIÓN) =====

// Auth Service - Login y Register
app.use('/api/auth', createProxyMiddleware({
  target: process.env.USERS_SERVICE_URL || 'http://localhost:3002',
  changeOrigin: true,
  pathRewrite: {
    '^/api/auth': '/auth'
  },
  onError: (err, req, res) => {
    res.status(503).json({ error: 'Auth service unavailable' });
  }
}));

// Subastas públicas (Solo lectura)
app.use('/api/auctions/public', createProxyMiddleware({
  target: process.env.AUCTIONS_SERVICE_URL || 'http://localhost:3003',
  changeOrigin: true,
  pathRewrite: {
    '^/api/auctions/public': '/auctions/public'
  },
  onError: (err, req, res) => {
    res.status(503).json({ error: 'Auctions service unavailable' });
  }
}));

// ===== MIDDLEWARE DE AUTENTICACIÓN =====
const { verifyToken } = require('./middleware/auth');

app.use('/api/auctions', verifyToken);
app.use('/api/bids', verifyToken);
app.use('/api/payments', verifyToken);
app.use('/api/users', verifyToken);

// ===== RUTAS PROTEGIDAS =====

// Users Service
app.use('/api/users', createProxyMiddleware({
  target: process.env.USERS_SERVICE_URL || 'http://localhost:3002',
  changeOrigin: true,
  pathRewrite: {
    '^/api/users': '/users'
  },
  onError: (err, req, res) => {
    res.status(503).json({ error: 'Users service unavailable' });
  }
}));

// Auctions Service
app.use('/api/auctions', createProxyMiddleware({
  target: process.env.AUCTIONS_SERVICE_URL || 'http://localhost:3003',
  changeOrigin: true,
  pathRewrite: {
    '^/api/auctions': '/auctions'
  },
  onError: (err, req, res) => {
    res.status(503).json({ error: 'Auctions service unavailable' });
  }
}));

// Bids Service
app.use('/api/bids', createProxyMiddleware({
  target: process.env.BIDS_SERVICE_URL || 'http://localhost:3004',
  changeOrigin: true,
  pathRewrite: {
    '^/api/bids': '/bids'
  },
  onError: (err, req, res) => {
    res.status(503).json({ error: 'Bids service unavailable' });
  }
}));

// Payments Service
app.use('/api/payments', createProxyMiddleware({
  target: process.env.PAYMENTS_SERVICE_URL || 'http://localhost:3005',
  changeOrigin: true,
  pathRewrite: {
    '^/api/payments': '/payments'
  },
  onError: (err, req, res) => {
    res.status(503).json({ error: 'Payments service unavailable' });
  }
}));

// ===== MANEJO DE ERRORES =====
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ===== RUTAS NO ENCONTRADAS =====
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ===== INICIAR SERVIDOR =====
app.listen(PORT, () => {
  console.log(`🚀 API Gateway corriendo en puerto ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 CORS Origin: ${process.env.CORS_ORIGIN || 'http://localhost:3000'}`);
});
