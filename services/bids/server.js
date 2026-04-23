const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3004;

// ===== DATABASE SETUP =====
const db = new sqlite3.Database(process.env.DB_PATH || './data/auction.db', (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('✅ Conectado a SQLite - Bids Service');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS bids (
      id TEXT PRIMARY KEY,
      auctionId TEXT NOT NULL,
      bidderId TEXT NOT NULL,
      bidAmount REAL NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (auctionId) REFERENCES auctions(id)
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
  res.json({ status: 'OK', service: 'Bids' });
});

// Realizar puja
app.post('/bids', verifyToken, [
  body('auctionId').notEmpty(),
  body('bidAmount').isFloat({ min: 0 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { auctionId, bidAmount } = req.body;
  const bidId = uuidv4();

  // Verificar que la puja sea válida
  db.get(
    `SELECT currentPrice FROM auctions WHERE id = ?`,
    [auctionId],
    (err, auction) => {
      if (err || !auction) {
        return res.status(404).json({ error: 'Subasta no encontrada' });
      }

      if (bidAmount <= auction.currentPrice) {
        return res.status(400).json({ error: 'La puja debe ser mayor que el precio actual' });
      }

      // Insertar puja
      db.run(
        `INSERT INTO bids (id, auctionId, bidderId, bidAmount) VALUES (?, ?, ?, ?)`,
        [bidId, auctionId, req.userId, bidAmount],
        function(err) {
          if (err) {
            return res.status(400).json({ error: 'Error creating bid' });
          }

          // Actualizar precio actual de la subasta
          db.run(
            `UPDATE auctions SET currentPrice = ? WHERE id = ?`,
            [bidAmount, auctionId],
            (err) => {
              if (err) {
                return res.status(400).json({ error: 'Error updating auction' });
              }

              // Emitir evento al Socket Server
              emitBidEvent(auctionId, bidId, bidAmount, req.userId);

              res.json({ 
                message: 'Puja registrada', 
                bidId,
                bid: { id: bidId, auctionId, bidderId: req.userId, bidAmount }
              });
            }
          );
        }
      );
    }
  );
});

// Obtener pujas de una subasta
app.get('/bids/auction/:auctionId', (req, res) => {
  const { auctionId } = req.params;

  db.all(
    `SELECT * FROM bids WHERE auctionId = ? ORDER BY createdAt DESC`,
    [auctionId],
    (err, bids) => {
      if (err) {
        return res.status(500).json({ error: 'Error fetching bids' });
      }
      res.json(bids || []);
    }
  );
});

// Obtener mis pujas
app.get('/bids/user/:userId', verifyToken, (req, res) => {
  const { userId } = req.params;

  if (userId !== req.userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  db.all(
    `SELECT * FROM bids WHERE bidderId = ? ORDER BY createdAt DESC`,
    [userId],
    (err, bids) => {
      if (err) {
        return res.status(500).json({ error: 'Error fetching bids' });
      }
      res.json(bids || []);
    }
  );
});

// Función para emitir evento (simulado, en producción usar Socket.io)
function emitBidEvent(auctionId, bidId, bidAmount, bidderId) {
  // Aquí se podría emitir a través de Socket.io al socket-server
  // Para ahora solo lo logeamos
  console.log(`📊 Nueva puja: Subasta ${auctionId}, Monto: ${bidAmount}, Pujador: ${bidderId}`);
}

// ===== MANEJO DE ERRORES =====
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ===== INICIAR SERVIDOR =====
app.listen(PORT, () => {
  console.log(`🚀 Bids Service corriendo en puerto ${PORT}`);
});
