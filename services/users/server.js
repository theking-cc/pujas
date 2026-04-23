const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3002;

// ===== DATABASE SETUP =====
const db = new sqlite3.Database(process.env.DB_PATH || './data/auction.db', (err) => {
  if (err) {
    console.error('Database connection error:', err);
  } else {
    console.log('✅ Conectado a SQLite - Users Service');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      firstName TEXT,
      lastName TEXT,
      avatar TEXT,
      role TEXT DEFAULT 'user',
      verified INTEGER DEFAULT 0,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// ===== MIDDLEWARES =====
app.use(cors());
app.use(express.json());

// Verificar Token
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
  res.json({ status: 'OK', service: 'Users' });
});

// Registro
app.post('/auth/register', [
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').notEmpty(),
  body('lastName').notEmpty()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password, firstName, lastName } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  const userId = Date.now().toString();

  db.run(
    `INSERT INTO users (id, email, password, firstName, lastName) VALUES (?, ?, ?, ?, ?)`,
    [userId, email, hashedPassword, firstName, lastName],
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'Email ya registrado' });
      }

      const token = jwt.sign(
        { userId, email, role: 'user' },
        process.env.JWT_SECRET || 'your_secret',
        { expiresIn: '24h' }
      );

      res.json({ 
        message: 'Usuario registrado', 
        token,
        user: { id: userId, email, firstName, lastName }
      });
    }
  );
});

// Login
app.post('/auth/login', [
  body('email').isEmail(),
  body('password').notEmpty()
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  db.get(
    `SELECT * FROM users WHERE email = ?`,
    [email],
    async (err, user) => {
      if (err || !user) {
        return res.status(401).json({ error: 'Email o contraseña incorrectos' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Email o contraseña incorrectos' });
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'your_secret',
        { expiresIn: '24h' }
      );

      res.json({ 
        message: 'Sesión iniciada',
        token,
        user: { 
          id: user.id, 
          email: user.email, 
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role
        }
      });
    }
  );
});

// Obtener perfil
app.get('/users/:id', verifyToken, (req, res) => {
  const { id } = req.params;

  db.get(
    `SELECT id, email, firstName, lastName, avatar, role, createdAt FROM users WHERE id = ?`,
    [id],
    (err, user) => {
      if (err || !user) {
        return res.status(404).json({ error: 'Usuario no encontrado' });
      }
      res.json(user);
    }
  );
});

// Actualizar perfil
app.put('/users/:id', verifyToken, (req, res) => {
  const { id } = req.params;
  const { firstName, lastName, avatar } = req.body;

  db.run(
    `UPDATE users SET firstName = ?, lastName = ?, avatar = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`,
    [firstName, lastName, avatar, id],
    function(err) {
      if (err) {
        return res.status(400).json({ error: 'Error actualizando perfil' });
      }
      res.json({ message: 'Perfil actualizado' });
    }
  );
});

// ===== MANEJO DE ERRORES =====
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// ===== INICIAR SERVIDOR =====
app.listen(PORT, () => {
  console.log(`🚀 Users Service corriendo en puerto ${PORT}`);
});
