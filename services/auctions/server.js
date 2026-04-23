const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3003;

// ===== DATABASE SETUP =====
const db = new sqlite3.Database(process.env.DB_PATH || './data/auction.db', (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('✅ Conectado a SQLite - Auctions Service');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS auctions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      startPrice REAL NOT NULL,
      currentPrice REAL,
      sellerId TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      startDate DATETIME,
      endDate DATETIME,
      image TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS auction_watchers (
      id TEXT PRIMARY KEY,
      auctionId TEXT NOT NULL,
      userId TEXT NOT NULL,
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
  res.json({ status: 'OK', service: 'Auctions' });
});

// Listar subastas públicas
app.get('/auctions/public', (req, res) => {
  const { category, status } = req.query;
  
  let query = `SELECT * FROM auctions WHERE status = ?`;
  let params = [status || 'active'];

  if (category) {
    query += ` AND category = ?`;
    params.push(category);
  }

  db.all(query, params, (err, auctions) => {
    if (err) {
      return res.status(500).json({ error: 'Error fetching auctions' });
    }
    res.json(auctions || []);
  });
});

// Crear subasta (protegido)
app.post('/auctions', verifyToken, [
  body('title').notEmpty(),
  body('startPrice').isFloat({ min: 0 }),
  body('endDate').notEmpty()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, description, category, startPrice, endDate, image } = req.body;
  const auctionId = uuidv4();

  db.run(
    `INSERT INTO auctions (id, title, description, category, startPrice, currentPrice, sellerId, endDate, image)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [auctionId, title, description, category, startPrice, startPrice, req.userId, endDate, image],
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'Error creating auction' });
      }
      res.json({ message: 'Subasta creada', auctionId });
    }
  );
});

// Obtener subasta
app.get('/auctions/:id', (req, res) => {
  const { id } = req.params;

  db.get(
    `SELECT * FROM auctions WHERE id = ?`,
    [id],
    (err, auction) => {
      if (err || !auction) {
        return res.status(404).json({ error: 'Subasta no encontrada' });
      }
      res.json(auction);
    }
  );
});

// Actualizar subasta
app.put('/auctions/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { title, description, status } = req.body;

  db.run(
    `UPDATE auctions SET title = ?, description = ?, status = ?, updatedAt = CURRENT_TIMESTAMP 
     WHERE id = ? AND sellerId = ?`,
    [title, description, status, id, req.userId],
    function(err) {
      if (err || this.changes === 0) {
        return res.status(400).json({ error: 'Error updating auction' });
      }
      res.json({ message: 'Subasta actualizada' });
    }
  );
});

// Eliminar subasta
app.delete('/auctions/:id', verifyToken, (req, res) => {
  const { id } = req.params;

  db.run(
    `DELETE FROM auctions WHERE id = ? AND sellerId = ?`,
    [id, req.userId],
    function(err) {
      if (err || this.changes === 0) {
        return res.status(400).json({ error: 'Error deleting auction' });
      }
      res.json({ message: 'Subasta eliminada' });
    }
  );
});

// Obtener historial de pujas
app.get('/auctions/:id/bids', (req, res) => {
  const { id } = req.params;

  try {
    axios.get(`${process.env.BIDS_SERVICE_URL || 'http://localhost:3004'}/bids/auction/${id}`)
      .then(response => res.json(response.data))
      .catch(error => res.status(500).json({ error: 'Error fetching bids' }));
  } catch (error) {
    res.status(500).json({ error: 'Error' });
  }
});

// ===== MANEJO DE ERRORES =====
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ===== INICIAR SERVIDOR =====
app.listen(PORT, () => {
  console.log(`🚀 Auctions Service corriendo en puerto ${PORT}`);
});
