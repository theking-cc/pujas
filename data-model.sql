-- ============================================================================
-- MODELO DE DATOS SQL - PLATAFORMA DE SUBASTAS EN VIVO
-- Version: 1.0.0
-- Database: SQLite3 / PostgreSQL / MySQL
-- ============================================================================

-- ============================================================================
-- 1. TABLA: USERS (Gestión de Usuarios)
-- ============================================================================
-- Almacena información de usuarios, compradores y vendedores

CREATE TABLE IF NOT EXISTS users (
  -- Identificadores
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  
  -- Credenciales
  password TEXT NOT NULL,
  
  -- Información Personal
  firstName TEXT,
  lastName TEXT,
  avatar TEXT,
  
  -- Roles y Permisos
  role TEXT DEFAULT 'user' CHECK(role IN ('user', 'seller', 'admin')),
  
  -- Estado
  verified INTEGER DEFAULT 0,
  
  -- Auditoría
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_createdAt ON users(createdAt);


-- ============================================================================
-- 2. TABLA: AUCTIONS (Gestión de Subastas)
-- ============================================================================
-- Almacena todas las subastas con sus detalles, precios y estado

CREATE TABLE IF NOT EXISTS auctions (
  -- Identificadores
  id TEXT PRIMARY KEY,
  sellerId TEXT NOT NULL,
  
  -- Información Básica
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  image TEXT,
  
  -- Precios
  startPrice REAL NOT NULL,
  currentPrice REAL,
  
  -- Fechas
  startDate DATETIME,
  endDate DATETIME,
  
  -- Estado
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'ended', 'cancelled')),
  
  -- Auditoría
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  -- Relaciones
  FOREIGN KEY (sellerId) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_auctions_sellerId ON auctions(sellerId);
CREATE INDEX IF NOT EXISTS idx_auctions_status ON auctions(status);
CREATE INDEX IF NOT EXISTS idx_auctions_category ON auctions(category);
CREATE INDEX IF NOT EXISTS idx_auctions_endDate ON auctions(endDate);
CREATE INDEX IF NOT EXISTS idx_auctions_createdAt ON auctions(createdAt);


-- ============================================================================
-- 3. TABLA: BIDS (Registro de Pujas)
-- ============================================================================
-- Registro auditable de todas las pujas realizadas

CREATE TABLE IF NOT EXISTS bids (
  -- Identificadores
  id TEXT PRIMARY KEY,
  auctionId TEXT NOT NULL,
  bidderId TEXT NOT NULL,
  
  -- Monto
  bidAmount REAL NOT NULL,
  
  -- Auditoría
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  -- Relaciones
  FOREIGN KEY (auctionId) REFERENCES auctions(id) ON DELETE CASCADE,
  FOREIGN KEY (bidderId) REFERENCES users(id) ON DELETE CASCADE,
  
  -- Constraints
  CONSTRAINT bid_amount_positive CHECK(bidAmount > 0)
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_bids_auctionId ON bids(auctionId);
CREATE INDEX IF NOT EXISTS idx_bids_bidderId ON bids(bidderId);
CREATE INDEX IF NOT EXISTS idx_bids_auctionId_createdAt ON bids(auctionId, createdAt DESC);
CREATE INDEX IF NOT EXISTS idx_bids_createdAt ON bids(createdAt);


-- ============================================================================
-- 4. TABLA: PAYMENTS (Historial de Pagos)
-- ============================================================================
-- Registra todas las transacciones de pago con trazabilidad completa

CREATE TABLE IF NOT EXISTS payments (
  -- Identificadores
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  auctionId TEXT,
  
  -- Montos
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'ARS',
  
  -- Método y Estado
  method TEXT CHECK(method IN ('mercadopago', 'card', 'transfer')),
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'failed')),
  
  -- Datos de Método de Pago
  mercadopagoId TEXT,
  cardLast4 TEXT,
  accountInfo TEXT,
  
  -- Descripción
  description TEXT,
  
  -- Auditoría
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  -- Relaciones
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (auctionId) REFERENCES auctions(id) ON DELETE SET NULL,
  
  -- Constraints
  CONSTRAINT payment_amount_positive CHECK(amount > 0)
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_payments_userId ON payments(userId);
CREATE INDEX IF NOT EXISTS idx_payments_auctionId ON payments(auctionId);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_method ON payments(method);
CREATE INDEX IF NOT EXISTS idx_payments_mercadopagoId ON payments(mercadopagoId);
CREATE INDEX IF NOT EXISTS idx_payments_createdAt ON payments(createdAt);


-- ============================================================================
-- 5. TABLA: PAYMENT_METHODS (Métodos de Pago Guardados)
-- ============================================================================
-- Permite que usuarios guarden múltiples métodos de pago

CREATE TABLE IF NOT EXISTS payment_methods (
  -- Identificadores
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  
  -- Tipo de Método
  type TEXT CHECK(type IN ('card', 'bank_account')),
  
  -- Datos (según tipo)
  cardLast4 TEXT,
  bankAccount TEXT,
  
  -- Preferencia
  isDefault INTEGER DEFAULT 0,
  
  -- Auditoría
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  -- Relaciones
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_payment_methods_userId ON payment_methods(userId);
CREATE INDEX IF NOT EXISTS idx_payment_methods_isDefault ON payment_methods(isDefault);


-- ============================================================================
-- 6. TABLA: AUCTION_WATCHERS (Observadores de Subastas)
-- ============================================================================
-- Registra qué usuarios están observando una subasta para notificaciones

CREATE TABLE IF NOT EXISTS auction_watchers (
  -- Identificadores
  id TEXT PRIMARY KEY,
  auctionId TEXT NOT NULL,
  userId TEXT NOT NULL,
  
  -- Auditoría
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  -- Relaciones
  FOREIGN KEY (auctionId) REFERENCES auctions(id) ON DELETE CASCADE,
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
  
  -- Unicidad: un usuario solo puede observar una vez cada subasta
  UNIQUE(auctionId, userId)
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_auction_watchers_auctionId ON auction_watchers(auctionId);
CREATE INDEX IF NOT EXISTS idx_auction_watchers_userId ON auction_watchers(userId);


-- ============================================================================
-- 7. TABLA: NOTIFICATIONS (Sistema de Notificaciones)
-- ============================================================================
-- Almacena notificaciones para usuarios

CREATE TABLE IF NOT EXISTS notifications (
  -- Identificadores
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  
  -- Contenido
  type TEXT,
  title TEXT NOT NULL,
  message TEXT,
  data TEXT,
  
  -- Estado
  read INTEGER DEFAULT 0,
  
  -- Auditoría
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  -- Relaciones
  FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_notifications_userId ON notifications(userId);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_createdAt ON notifications(createdAt);


-- ============================================================================
-- VISTAS ÚTILES (para consultas comunes)
-- ============================================================================

-- Vista: Subastas activas con información del vendedor
CREATE VIEW IF NOT EXISTS active_auctions AS
SELECT 
  a.id,
  a.title,
  a.description,
  a.category,
  a.startPrice,
  a.currentPrice,
  a.image,
  a.startDate,
  a.endDate,
  u.id as sellerId,
  u.firstName as sellerFirstName,
  u.lastName as sellerLastName,
  u.avatar as sellerAvatar,
  COUNT(DISTINCT b.id) as totalBids,
  MAX(b.bidAmount) as maxBid
FROM auctions a
LEFT JOIN users u ON a.sellerId = u.id
LEFT JOIN bids b ON a.id = b.auctionId
WHERE a.status = 'active' AND a.endDate > datetime('now')
GROUP BY a.id;

-- Vista: Subastas ganadas por usuario
CREATE VIEW IF NOT EXISTS user_won_auctions AS
SELECT DISTINCT
  a.id,
  a.title,
  a.currentPrice,
  b.bidderId,
  u.firstName,
  u.lastName,
  a.endDate,
  a.status
FROM auctions a
INNER JOIN (
  SELECT auctionId, bidderId, MAX(bidAmount) as maxBid
  FROM bids
  GROUP BY auctionId
) b ON a.id = b.auctionId AND a.currentPrice = b.maxBid
LEFT JOIN users u ON b.bidderId = u.id
WHERE a.status = 'ended';

-- Vista: Historial de transacciones por usuario
CREATE VIEW IF NOT EXISTS user_transactions AS
SELECT 
  p.id,
  p.userId,
  p.amount,
  p.currency,
  p.method,
  p.status,
  a.title as auctionTitle,
  p.description,
  p.createdAt
FROM payments p
LEFT JOIN auctions a ON p.auctionId = a.id;

-- Vista: Estadísticas de subastas
CREATE VIEW IF NOT EXISTS auction_statistics AS
SELECT
  a.id,
  a.title,
  a.startPrice,
  a.currentPrice,
  ROUND((a.currentPrice - a.startPrice) / a.startPrice * 100, 2) as priceIncrease,
  COUNT(DISTINCT b.id) as totalBids,
  COUNT(DISTINCT aw.id) as totalWatchers,
  ROUND((julianday(a.endDate) - julianday('now')) * 24, 1) as hoursRemaining
FROM auctions a
LEFT JOIN bids b ON a.id = b.auctionId
LEFT JOIN auction_watchers aw ON a.id = aw.auctionId
WHERE a.status = 'active'
GROUP BY a.id;


-- ============================================================================
-- TRIGGERS (Para auditoría y actualizaciones automáticas)
-- ============================================================================

-- Actualizar updatedAt automáticamente en auctions
CREATE TRIGGER IF NOT EXISTS update_auctions_timestamp
AFTER UPDATE ON auctions
FOR EACH ROW
BEGIN
  UPDATE auctions SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Actualizar updatedAt automáticamente en payments
CREATE TRIGGER IF NOT EXISTS update_payments_timestamp
AFTER UPDATE ON payments
FOR EACH ROW
BEGIN
  UPDATE payments SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Actualizar updatedAt automáticamente en users
CREATE TRIGGER IF NOT EXISTS update_users_timestamp
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
  UPDATE users SET updatedAt = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;


-- ============================================================================
-- DATOS DE REFERENCIA (Categorías de Subastas)
-- ============================================================================

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO categories (id, name, description, icon) VALUES
('cat_electronics', 'Electrónica', 'Computadoras, teléfonos, accesorios', '📱'),
('cat_art', 'Arte', 'Pinturas, esculturas, colecciones', '🎨'),
('cat_vehicles', 'Vehículos', 'Autos, motos, repuestos', '🚗'),
('cat_jewelry', 'Joyería', 'Anillos, collares, pulseras', '💎'),
('cat_collectibles', 'Coleccionables', 'Figuras, monedas, tarjetas', '🎁'),
('cat_furniture', 'Muebles', 'Mesas, sillas, decoración', '🪑'),
('cat_books', 'Libros', 'Novelas, educativos, raros', '📚'),
('cat_sports', 'Deportes', 'Equipamiento deportivo', '⚽');


-- ============================================================================
-- CONSULTAS ÚTILES PARA DESARROLLO
-- ============================================================================

/*
-- Obtener subastas activas con información completa:
SELECT * FROM active_auctions
ORDER BY endDate ASC;

-- Obtener pujas de una subasta específica:
SELECT u.firstName, u.lastName, b.bidAmount, b.createdAt
FROM bids b
JOIN users u ON b.bidderId = u.id
WHERE b.auctionId = 'auction_id'
ORDER BY b.bidAmount DESC;

-- Obtener pago de una transacción:
SELECT * FROM payments
WHERE id = 'payment_id';

-- Obtener subastas observadas por un usuario:
SELECT a.* FROM auctions a
JOIN auction_watchers aw ON a.id = aw.auctionId
WHERE aw.userId = 'user_id' AND a.status = 'active';

-- Obtener estadísticas de un usuario:
SELECT 
  COUNT(DISTINCT a.id) as auctionsCreated,
  COUNT(DISTINCT b.id) as bidsMade,
  COUNT(DISTINCT p.id) as paymentsMade
FROM users u
LEFT JOIN auctions a ON u.id = a.sellerId
LEFT JOIN bids b ON u.id = b.bidderId
LEFT JOIN payments p ON u.id = p.userId
WHERE u.id = 'user_id';

-- Obtener notificaciones sin leer:
SELECT * FROM notifications
WHERE userId = 'user_id' AND read = 0
ORDER BY createdAt DESC;
*/

-- ============================================================================
-- FIN DEL MODELO DE DATOS
-- ============================================================================
