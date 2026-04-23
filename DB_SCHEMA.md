# 📊 Documentación de Base de Datos

## Estructura de Tablas

### 1. **users** - Gestión de usuarios
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  firstName TEXT,
  lastName TEXT,
  avatar TEXT,
  role TEXT DEFAULT 'user',           -- 'user', 'seller', 'admin'
  verified INTEGER DEFAULT 0,          -- 0: no verificado, 1: verificado
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 2. **auctions** - Gestión de subastas
```sql
CREATE TABLE auctions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,                      -- electronics, art, vehicles, etc.
  startPrice REAL NOT NULL,
  currentPrice REAL,
  sellerId TEXT NOT NULL,
  status TEXT DEFAULT 'active',       -- 'active', 'ended', 'cancelled'
  startDate DATETIME,
  endDate DATETIME,
  image TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sellerId) REFERENCES users(id)
);
```

### 3. **bids** - Registro de pujas
```sql
CREATE TABLE bids (
  id TEXT PRIMARY KEY,
  auctionId TEXT NOT NULL,
  bidderId TEXT NOT NULL,
  bidAmount REAL NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (auctionId) REFERENCES auctions(id),
  FOREIGN KEY (bidderId) REFERENCES users(id)
);
```

### 4. **payments** - Historial de pagos
```sql
CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  auctionId TEXT,
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'ARS',        -- ARS, USD, etc.
  method TEXT,                        -- 'mercadopago', 'card', 'transfer'
  status TEXT DEFAULT 'pending',      -- 'pending', 'approved', 'failed'
  mercadopagoId TEXT,                -- ID de MercadoPago
  cardLast4 TEXT,                     -- Últimos 4 dígitos de tarjeta
  accountInfo TEXT,                   -- Información bancaria (JSON)
  description TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

### 5. **payment_methods** - Métodos de pago guardados
```sql
CREATE TABLE payment_methods (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  type TEXT,                          -- 'card', 'bank_account'
  cardLast4 TEXT,
  bankAccount TEXT,
  isDefault INTEGER DEFAULT 0,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

### 6. **auction_watchers** - Usuarios observando subastas
```sql
CREATE TABLE auction_watchers (
  id TEXT PRIMARY KEY,
  auctionId TEXT NOT NULL,
  userId TEXT NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (auctionId) REFERENCES auctions(id),
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

## Índices Recomendados

```sql
-- Búsquedas rápidas
CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_category ON auctions(category);
CREATE INDEX idx_auctions_sellerId ON auctions(sellerId);
CREATE INDEX idx_bids_auctionId ON bids(auctionId);
CREATE INDEX idx_bids_bidderId ON bids(bidderId);
CREATE INDEX idx_payments_userId ON payments(userId);
CREATE INDEX idx_payments_status ON payments(status);

-- Búsquedas por tiempo
CREATE INDEX idx_auctions_endDate ON auctions(endDate);
CREATE INDEX idx_bids_createdAt ON bids(createdAt);
```

## Consultas Útiles

### Top 10 subastas más activas
```sql
SELECT a.*, COUNT(b.id) as bid_count
FROM auctions a
LEFT JOIN bids b ON a.id = b.auctionId
WHERE a.status = 'active'
GROUP BY a.id
ORDER BY bid_count DESC
LIMIT 10;
```

### Usuarios con más subastas ganadas
```sql
SELECT u.id, u.email, COUNT(DISTINCT b.auctionId) as wins
FROM users u
JOIN bids b ON u.id = b.bidderId
WHERE b.auctionId IN (
  SELECT id FROM auctions WHERE status = 'ended'
)
GROUP BY u.id
ORDER BY wins DESC;
```

### Ingresos totales por método de pago
```sql
SELECT method, COUNT(*) as transactions, SUM(amount) as total
FROM payments
WHERE status = 'approved'
GROUP BY method;
```

### Subastas cercanas a finalizar (próximas 24 horas)
```sql
SELECT * FROM auctions
WHERE status = 'active'
AND endDate BETWEEN datetime('now') AND datetime('now', '+1 day')
ORDER BY endDate ASC;
```

## Migración de Datos

### Backup
```bash
sqlite3 auction.db ".backup backup.db"
```

### Restore
```bash
sqlite3 auction.db ".restore backup.db"
```

### Exportar a CSV
```bash
sqlite3 auction.db
.mode csv
.output auctions.csv
SELECT * FROM auctions;
```

## Mantenimiento

### Limpiar pagos fallidos antiguos
```sql
DELETE FROM payments
WHERE status = 'failed'
AND createdAt < datetime('now', '-30 days');
```

### Finalizar subastas expiradas
```sql
UPDATE auctions
SET status = 'ended'
WHERE status = 'active'
AND endDate < datetime('now');
```

### Vacuum (Optimizar base de datos)
```bash
sqlite3 auction.db VACUUM;
```
