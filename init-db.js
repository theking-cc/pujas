#!/usr/bin/env node

/**
 * Script de inicialización de Base de Datos SQLite3
 * Crea todas las tablas necesarias para la plataforma de subastas
 * 
 * Uso: node init-db.js [--seed]
 * --seed: Insertará datos de ejemplo
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

// Configuración
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'auction.db');
const SEED_DATA = process.argv.includes('--seed');

// Crear directorio si no existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  console.log(`✅ Directorio creado: ${DATA_DIR}`);
}

// Conectar a la BD
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('❌ Error conectando a la base de datos:', err.message);
    process.exit(1);
  }
  console.log(`✅ Conectado a SQLite3: ${DB_PATH}`);
  initializeDatabase();
});

/**
 * Función para ejecutar SQL con promesas
 */
function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function getAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

/**
 * Función principal de inicialización
 */
async function initializeDatabase() {
  try {
    console.log('\n📋 Iniciando creación de tablas...\n');

    // 1. Tabla: users
    await runAsync(`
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
    console.log('✅ Tabla: users');

    // 2. Tabla: auctions
    await runAsync(`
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
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sellerId) REFERENCES users(id)
      )
    `);
    console.log('✅ Tabla: auctions');

    // 3. Tabla: bids
    await runAsync(`
      CREATE TABLE IF NOT EXISTS bids (
        id TEXT PRIMARY KEY,
        auctionId TEXT NOT NULL,
        bidderId TEXT NOT NULL,
        bidAmount REAL NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (auctionId) REFERENCES auctions(id),
        FOREIGN KEY (bidderId) REFERENCES users(id)
      )
    `);
    console.log('✅ Tabla: bids');

    // 4. Tabla: payments
    await runAsync(`
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        auctionId TEXT,
        amount REAL NOT NULL,
        currency TEXT DEFAULT 'ARS',
        method TEXT,
        status TEXT DEFAULT 'pending',
        mercadopagoId TEXT,
        cardLast4 TEXT,
        accountInfo TEXT,
        description TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id)
      )
    `);
    console.log('✅ Tabla: payments');

    // 5. Tabla: payment_methods
    await runAsync(`
      CREATE TABLE IF NOT EXISTS payment_methods (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        type TEXT,
        cardLast4 TEXT,
        bankAccount TEXT,
        isDefault INTEGER DEFAULT 0,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id)
      )
    `);
    console.log('✅ Tabla: payment_methods');

    // 6. Tabla: auction_watchers
    await runAsync(`
      CREATE TABLE IF NOT EXISTS auction_watchers (
        id TEXT PRIMARY KEY,
        auctionId TEXT NOT NULL,
        userId TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (auctionId) REFERENCES auctions(id),
        FOREIGN KEY (userId) REFERENCES users(id)
      )
    `);
    console.log('✅ Tabla: auction_watchers');

    // 7. Tabla: notifications
    await runAsync(`
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        userId TEXT NOT NULL,
        type TEXT,
        title TEXT,
        message TEXT,
        read INTEGER DEFAULT 0,
        data TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (userId) REFERENCES users(id)
      )
    `);
    console.log('✅ Tabla: notifications');

    // Crear índices
    console.log('\n📍 Creando índices...\n');
    
    await runAsync('CREATE INDEX IF NOT EXISTS idx_auctions_sellerId ON auctions(sellerId)');
    console.log('✅ Índice: auctions.sellerId');

    await runAsync('CREATE INDEX IF NOT EXISTS idx_auctions_status ON auctions(status)');
    console.log('✅ Índice: auctions.status');

    await runAsync('CREATE INDEX IF NOT EXISTS idx_bids_auctionId ON bids(auctionId)');
    console.log('✅ Índice: bids.auctionId');

    await runAsync('CREATE INDEX IF NOT EXISTS idx_bids_bidderId ON bids(bidderId)');
    console.log('✅ Índice: bids.bidderId');

    await runAsync('CREATE INDEX IF NOT EXISTS idx_payments_userId ON payments(userId)');
    console.log('✅ Índice: payments.userId');

    await runAsync('CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)');
    console.log('✅ Índice: payments.status');

    await runAsync('CREATE INDEX IF NOT EXISTS idx_auction_watchers_userId ON auction_watchers(userId)');
    console.log('✅ Índice: auction_watchers.userId');

    await runAsync('CREATE INDEX IF NOT EXISTS idx_notifications_userId ON notifications(userId)');
    console.log('✅ Índice: notifications.userId');

    if (SEED_DATA) {
      console.log('\n🌱 Insertando datos de ejemplo...\n');
      await seedDatabase();
    }

    console.log('\n✅ ¡Base de datos inicializada correctamente!');
    console.log(`📁 Ubicación: ${DB_PATH}`);
    
    db.close();
    process.exit(0);

  } catch (error) {
    console.error('❌ Error durante la inicialización:', error.message);
    db.close();
    process.exit(1);
  }
}

/**
 * Insertar datos de ejemplo
 */
async function seedDatabase() {
  try {
    // Hash de contraseña (en producción usar bcryptjs)
    const hashPassword = (pwd) => crypto.createHash('sha256').update(pwd).digest('hex');

    // Crear usuarios de ejemplo
    const user1Id = uuidv4();
    const user2Id = uuidv4();
    const user3Id = uuidv4();

    await runAsync(
      `INSERT INTO users (id, email, password, firstName, lastName, role, verified) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user1Id, 'seller@example.com', hashPassword('password123'), 'Juan', 'Pérez', 'seller', 1]
    );
    console.log('✅ Usuario vendedor: seller@example.com');

    await runAsync(
      `INSERT INTO users (id, email, password, firstName, lastName, role, verified) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user2Id, 'buyer1@example.com', hashPassword('password123'), 'María', 'García', 'user', 1]
    );
    console.log('✅ Usuario comprador 1: buyer1@example.com');

    await runAsync(
      `INSERT INTO users (id, email, password, firstName, lastName, role, verified) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [user3Id, 'buyer2@example.com', hashPassword('password123'), 'Carlos', 'López', 'user', 1]
    );
    console.log('✅ Usuario comprador 2: buyer2@example.com');

    // Crear subastas de ejemplo
    const auction1Id = uuidv4();
    const auction2Id = uuidv4();

    const startDate = new Date();
    const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 días

    await runAsync(
      `INSERT INTO auctions (id, title, description, category, startPrice, currentPrice, sellerId, status, startDate, endDate, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        auction1Id,
        'iPhone 15 Pro',
        'iPhone 15 Pro de 256GB en excelente estado. Incluye caja y accesorios originales.',
        'electronics',
        50000,
        55000,
        user1Id,
        'active',
        startDate.toISOString(),
        endDate.toISOString(),
        'https://via.placeholder.com/400x300?text=iPhone+15+Pro'
      ]
    );
    console.log('✅ Subasta 1: iPhone 15 Pro');

    await runAsync(
      `INSERT INTO auctions (id, title, description, category, startPrice, currentPrice, sellerId, status, startDate, endDate, image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        auction2Id,
        'MacBook Pro M2',
        'MacBook Pro 14" M2, 16GB RAM, SSD 512GB. Excelente condición.',
        'electronics',
        80000,
        92000,
        user1Id,
        'active',
        startDate.toISOString(),
        endDate.toISOString(),
        'https://via.placeholder.com/400x300?text=MacBook+Pro'
      ]
    );
    console.log('✅ Subasta 2: MacBook Pro M2');

    // Crear pujas de ejemplo
    await runAsync(
      `INSERT INTO bids (id, auctionId, bidderId, bidAmount) VALUES (?, ?, ?, ?)`,
      [uuidv4(), auction1Id, user2Id, 55000]
    );

    await runAsync(
      `INSERT INTO bids (id, auctionId, bidderId, bidAmount) VALUES (?, ?, ?, ?)`,
      [uuidv4(), auction2Id, user2Id, 85000]
    );

    await runAsync(
      `INSERT INTO bids (id, auctionId, bidderId, bidAmount) VALUES (?, ?, ?, ?)`,
      [uuidv4(), auction2Id, user3Id, 92000]
    );
    console.log('✅ Pujas de ejemplo creadas');

    // Crear métodos de pago de ejemplo
    await runAsync(
      `INSERT INTO payment_methods (id, userId, type, cardLast4, isDefault)
       VALUES (?, ?, ?, ?, ?)`,
      [uuidv4(), user2Id, 'card', '4242', 1]
    );

    await runAsync(
      `INSERT INTO payment_methods (id, userId, type, bankAccount, isDefault)
       VALUES (?, ?, ?, ?, ?)`,
      [uuidv4(), user3Id, 'bank_account', 'CVU: 1234567890123456789012', 1]
    );
    console.log('✅ Métodos de pago de ejemplo');

    // Crear observadores de subasta
    await runAsync(
      `INSERT INTO auction_watchers (id, auctionId, userId) VALUES (?, ?, ?)`,
      [uuidv4(), auction1Id, user2Id]
    );

    await runAsync(
      `INSERT INTO auction_watchers (id, auctionId, userId) VALUES (?, ?, ?)`,
      [uuidv4(), auction2Id, user3Id]
    );
    console.log('✅ Observadores de subasta creados');

    console.log('\n📊 Resumen de datos de ejemplo:');
    console.log('   • 3 usuarios (1 vendedor, 2 compradores)');
    console.log('   • 2 subastas activas');
    console.log('   • 3 pujas realizadas');
    console.log('   • 2 métodos de pago guardados');
    console.log('   • 2 observadores de subasta');

  } catch (error) {
    console.error('❌ Error insertando datos de ejemplo:', error.message);
    throw error;
  }
}
