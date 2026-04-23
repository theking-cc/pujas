const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3005;

// ===== MERCADOPAGO SETUP =====
const mercadopago = require('mercadopago');

mercadopago.configure({
  access_token: process.env.MERCADOPAGO_ACCESS_TOKEN,
  integrator_id: process.env.MERCADOPAGO_APP_ID
});

// ===== DATABASE SETUP =====
const db = new sqlite3.Database(process.env.DB_PATH || './data/auction.db', (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('✅ Conectado a SQLite - Payments Service');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      auctionId TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'ARS',
      method TEXT,
      status TEXT DEFAULT 'pending',
      mercadopagoId TEXT,
      cardToken TEXT,
      accountInfo TEXT,
      description TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS payment_methods (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      type TEXT,
      cardLast4 TEXT,
      bankAccount TEXT,
      isDefault INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// ===== MIDDLEWARES =====
app.use(cors());
app.use(express.json());

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret');
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token inválido' });
  }
};

// ===== RUTAS =====

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Payments' });
});

// ===== MERCADOPAGO PAYMENTS =====

// Crear pago con MercadoPago
app.post('/payments/mercadopago', verifyToken, [
  body('auctionId').notEmpty(),
  body('amount').isFloat({ min: 0 }),
  body('description').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { auctionId, amount, description } = req.body;
  const paymentId = uuidv4();

  try {
    // Crear preferencia de pago en MercadoPago
    const preference = {
      items: [
        {
          title: description,
          unit_price: parseFloat(amount),
          quantity: 1,
          currency_id: 'ARS'
        }
      ],
      payer: {
        email: req.body.email || 'buyer@example.com'
      },
      back_urls: {
        success: `${process.env.FRONTEND_URL}/payment/success`,
        failure: `${process.env.FRONTEND_URL}/payment/failure`,
        pending: `${process.env.FRONTEND_URL}/payment/pending`
      },
      notification_url: process.env.PAYMENT_NOTIFICATION_URL,
      auto_return: 'approved',
      external_reference: paymentId
    };

    const response = await mercadopago.preferences.create(preference);

    // Guardar pago pendiente en BD
    db.run(
      `INSERT INTO payments (id, userId, auctionId, amount, method, status, mercadopagoId, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [paymentId, req.userId, auctionId, amount, 'mercadopago', 'pending', response.body.id, description],
      function(err) {
        if (err) {
          return res.status(400).json({ error: 'Error creating payment' });
        }
        res.json({
          message: 'Pago iniciado',
          paymentId,
          checkoutUrl: response.body.init_point
        });
      }
    );
  } catch (error) {
    console.error('MercadoPago error:', error);
    res.status(500).json({ error: 'Error creating payment' });
  }
});

// ===== CARD PAYMENTS =====

// Crear pago con tarjeta
app.post('/payments/card', verifyToken, [
  body('auctionId').notEmpty(),
  body('amount').isFloat({ min: 0 }),
  body('cardNumber').isCreditCard(),
  body('cardholderName').notEmpty(),
  body('expiryDate').matches(/^\d{2}\/\d{2}$/),
  body('cvv').isLength({ min: 3, max: 4 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { auctionId, amount, cardNumber, cardholderName, expiryDate, cvv } = req.body;
  const paymentId = uuidv4();

  try {
    // En producción, usar Mercadopago tokenize para tarjetas
    // Para este ejemplo, simulamos el pago
    
    const last4 = cardNumber.slice(-4);

    db.run(
      `INSERT INTO payments (id, userId, auctionId, amount, method, status, cardLast4, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [paymentId, req.userId, auctionId, amount, 'card', 'approved', last4, `Pago con tarjeta terminada en ${last4}`],
      function(err) {
        if (err) {
          return res.status(400).json({ error: 'Error creating payment' });
        }
        res.json({
          message: 'Pago aprobado',
          paymentId,
          status: 'approved',
          cardLast4: last4
        });
      }
    );
  } catch (error) {
    console.error('Card payment error:', error);
    res.status(500).json({ error: 'Error processing card payment' });
  }
});

// ===== BANK TRANSFER =====

// Crear pago por transferencia
app.post('/payments/transfer', verifyToken, [
  body('auctionId').notEmpty(),
  body('amount').isFloat({ min: 0 }),
  body('bankAccountName').notEmpty()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { auctionId, amount, bankAccountName } = req.body;
  const paymentId = uuidv4();

  // Datos bancarios ficticios (en producción, usar datos reales)
  const bankDetails = {
    bankName: 'Banco Ejemplo SA',
    accountNumber: '1234567890',
    cbu: '0123456789012345678901',
    alias: 'auction.payments.transfer',
    swift: 'BKEXARXX'
  };

  db.run(
    `INSERT INTO payments (id, userId, auctionId, amount, method, status, accountInfo, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [paymentId, req.userId, auctionId, amount, 'transfer', 'pending', JSON.stringify(bankDetails), `Transferencia a nombre de ${bankAccountName}`],
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'Error creating payment' });
      }
      res.json({
        message: 'Instrucciones de transferencia',
        paymentId,
        status: 'pending',
        bankDetails,
        amount,
        instructions: `Por favor realiza una transferencia de $${amount} ARS a la cuenta indicada. Referencia: ${paymentId}`
      });
    }
  );
});

// ===== PAYMENT MANAGEMENT =====

// Obtener estado del pago
app.get('/payments/:id', verifyToken, (req, res) => {
  const { id } = req.params;

  db.get(
    `SELECT * FROM payments WHERE id = ? AND userId = ?`,
    [id, req.userId],
    (err, payment) => {
      if (err || !payment) {
        return res.status(404).json({ error: 'Pago no encontrado' });
      }
      res.json(payment);
    }
  );
});

// Listar mis pagos
app.get('/payments', verifyToken, (req, res) => {
  db.all(
    `SELECT * FROM payments WHERE userId = ? ORDER BY createdAt DESC`,
    [req.userId],
    (err, payments) => {
      if (err) {
        return res.status(500).json({ error: 'Error fetching payments' });
      }
      res.json(payments || []);
    }
  );
});

// ===== WEBHOOK MERCADOPAGO =====
app.post('/payments/webhook', (req, res) => {
  const { data, type } = req.body;

  if (type === 'payment') {
    const paymentData = data;
    const externalReference = paymentData.external_reference;

    // Actualizar estado del pago en BD
    const newStatus = paymentData.status === 'approved' ? 'approved' : 
                      paymentData.status === 'pending' ? 'pending' : 'failed';

    db.run(
      `UPDATE payments SET status = ?, updatedAt = CURRENT_TIMESTAMP WHERE mercadopagoId = ?`,
      [newStatus, externalReference],
      function(err) {
        if (err) {
          console.error('Error updating payment:', err);
          return res.status(400).json({ error: 'Error' });
        }
        res.json({ message: 'Webhook processed' });
      }
    );
  } else {
    res.json({ message: 'Webhook received' });
  }
});

// ===== MANEJO DE ERRORES =====
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ===== INICIAR SERVIDOR =====
app.listen(PORT, () => {
  console.log(`🚀 Payments Service corriendo en puerto ${PORT}`);
  console.log(`💳 MercadoPago integrado`);
});
