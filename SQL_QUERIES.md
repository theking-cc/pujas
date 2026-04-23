-- ============================================================================
-- CONSULTAS SQL ÚTILES - PLATAFORMA DE SUBASTAS
-- ============================================================================
-- Ejemplos de consultas para operaciones comunes en la plataforma

-- ============================================================================
-- SECCIÓN 1: CONSULTAS DE USUARIOS
-- ============================================================================

-- 1.1 Obtener datos de un usuario
SELECT * FROM users WHERE id = 'user_id';

-- 1.2 Obtener usuario por email (para login)
SELECT id, firstName, lastName, email, role FROM users 
WHERE email = 'user@example.com';

-- 1.3 Obtener estadísticas del usuario
SELECT 
  u.id,
  u.firstName,
  u.lastName,
  COUNT(DISTINCT a.id) as totalAuctionsCreated,
  COUNT(DISTINCT b.id) as totalBidsMade,
  COUNT(DISTINCT p.id) as totalPayments,
  COUNT(DISTINCT aw.id) as totalAuctionsObserved
FROM users u
LEFT JOIN auctions a ON u.id = a.sellerId
LEFT JOIN bids b ON u.id = b.bidderId
LEFT JOIN payments p ON u.id = p.userId
LEFT JOIN auction_watchers aw ON u.id = aw.userId
WHERE u.id = 'user_id'
GROUP BY u.id;

-- 1.4 Listar todos los vendedores
SELECT id, firstName, lastName, avatar, email, createdAt
FROM users
WHERE role = 'seller'
ORDER BY createdAt DESC;

-- 1.5 Listar usuarios registrados en últimos 7 días
SELECT id, firstName, lastName, email, createdAt
FROM users
WHERE createdAt >= datetime('now', '-7 days')
ORDER BY createdAt DESC;

-- 1.6 Actualizar perfil de usuario
UPDATE users 
SET firstName = 'Juan', lastName = 'Pérez', avatar = 'http://...'
WHERE id = 'user_id';

-- 1.7 Verificar email
UPDATE users 
SET verified = 1, updatedAt = CURRENT_TIMESTAMP
WHERE email = 'user@example.com';


-- ============================================================================
-- SECCIÓN 2: CONSULTAS DE SUBASTAS
-- ============================================================================

-- 2.1 Obtener todas las subastas activas
SELECT 
  a.id, a.title, a.description, a.startPrice, a.currentPrice,
  u.firstName, u.lastName, a.image, a.endDate
FROM auctions a
LEFT JOIN users u ON a.sellerId = u.id
WHERE a.status = 'active' AND a.endDate > datetime('now')
ORDER BY a.endDate ASC;

-- 2.2 Obtener subastas activas por categoría
SELECT * FROM auctions
WHERE status = 'active' AND category = 'electronics'
AND endDate > datetime('now')
ORDER BY endDate ASC;

-- 2.3 Obtener detalles de una subasta específica
SELECT 
  a.id, a.title, a.description, a.category, 
  a.startPrice, a.currentPrice, a.status,
  a.image, a.startDate, a.endDate,
  u.id as sellerId, u.firstName, u.lastName, u.avatar,
  COUNT(DISTINCT b.id) as totalBids,
  COUNT(DISTINCT aw.id) as totalWatchers
FROM auctions a
LEFT JOIN users u ON a.sellerId = u.id
LEFT JOIN bids b ON a.id = b.auctionId
LEFT JOIN auction_watchers aw ON a.id = aw.auctionId
WHERE a.id = 'auction_id'
GROUP BY a.id;

-- 2.4 Obtener subastas creadas por un vendedor
SELECT id, title, startPrice, currentPrice, status, createdAt
FROM auctions
WHERE sellerId = 'seller_id'
ORDER BY createdAt DESC;

-- 2.5 Obtener subastas próximas a terminar (últimas 24 horas)
SELECT id, title, currentPrice, endDate
FROM auctions
WHERE status = 'active'
AND endDate BETWEEN datetime('now') AND datetime('now', '+24 hours')
ORDER BY endDate ASC;

-- 2.6 Obtener subastas que terminaron hace poco
SELECT id, title, currentPrice, endDate, status
FROM auctions
WHERE status = 'ended'
AND endDate >= datetime('now', '-7 days')
ORDER BY endDate DESC;

-- 2.7 Crear nueva subasta
INSERT INTO auctions (id, title, description, category, startPrice, 
currentPrice, sellerId, status, startDate, endDate, image)
VALUES (
  'auction_uuid',
  'iPhone 15 Pro',
  'Nuevo en caja',
  'electronics',
  50000,
  50000,
  'seller_uuid',
  'active',
  datetime('now'),
  datetime('now', '+7 days'),
  'image_url'
);

-- 2.8 Actualizar estado de subasta a finalizada
UPDATE auctions
SET status = 'ended', updatedAt = CURRENT_TIMESTAMP
WHERE id = 'auction_id' AND endDate <= datetime('now');

-- 2.9 Buscar subastas por título (búsqueda)
SELECT id, title, startPrice, currentPrice, image
FROM auctions
WHERE title LIKE '%iPhone%'
AND status = 'active'
ORDER BY createdAt DESC;


-- ============================================================================
-- SECCIÓN 3: CONSULTAS DE PUJAS
-- ============================================================================

-- 3.1 Obtener todas las pujas de una subasta (ordenadas por monto)
SELECT 
  b.id, b.bidAmount, b.createdAt,
  u.firstName, u.lastName, u.avatar
FROM bids b
JOIN users u ON b.bidderId = u.id
WHERE b.auctionId = 'auction_id'
ORDER BY b.bidAmount DESC;

-- 3.2 Obtener puja ganadora (máximo monto)
SELECT 
  b.id, b.bidAmount, b.createdAt,
  u.firstName, u.lastName, u.email
FROM bids b
JOIN users u ON b.bidderId = u.id
WHERE b.auctionId = 'auction_id'
ORDER BY b.bidAmount DESC
LIMIT 1;

-- 3.3 Obtener todas las pujas de un usuario
SELECT 
  b.id, b.bidAmount, b.createdAt,
  a.id as auctionId, a.title, a.currentPrice
FROM bids b
JOIN auctions a ON b.auctionId = a.id
WHERE b.bidderId = 'user_id'
ORDER BY b.createdAt DESC;

-- 3.4 Obtener pujas ganadas por un usuario
SELECT 
  a.id, a.title, b.bidAmount, a.endDate,
  COUNT(*) as totalBids
FROM bids b
JOIN auctions a ON b.auctionId = a.id
WHERE b.bidderId = 'user_id'
AND b.bidAmount = (
  SELECT MAX(bidAmount) FROM bids WHERE auctionId = a.id
)
ORDER BY a.endDate DESC;

-- 3.5 Contar pujas por subasta
SELECT 
  auctionId, COUNT(*) as totalBids, 
  MAX(bidAmount) as maxBid, 
  MIN(bidAmount) as minBid
FROM bids
GROUP BY auctionId
ORDER BY totalBids DESC;

-- 3.6 Insertar nueva puja
INSERT INTO bids (id, auctionId, bidderId, bidAmount)
VALUES ('bid_uuid', 'auction_id', 'user_id', 55000);

-- 3.7 Obtener historial de pujas de un usuario (últimas 30 días)
SELECT 
  b.id, a.title, b.bidAmount, b.createdAt
FROM bids b
JOIN auctions a ON b.auctionId = a.id
WHERE b.bidderId = 'user_id'
AND b.createdAt >= datetime('now', '-30 days')
ORDER BY b.createdAt DESC;

-- 3.8 Usuarios activos en bidding (últimas 24 horas)
SELECT DISTINCT 
  u.id, u.firstName, u.lastName, u.avatar,
  COUNT(DISTINCT b.id) as bidCount
FROM bids b
JOIN users u ON b.bidderId = u.id
WHERE b.createdAt >= datetime('now', '-24 hours')
GROUP BY u.id
ORDER BY bidCount DESC;


-- ============================================================================
-- SECCIÓN 4: CONSULTAS DE PAGOS
-- ============================================================================

-- 4.1 Obtener todos los pagos de un usuario
SELECT 
  id, amount, currency, method, status, description, createdAt
FROM payments
WHERE userId = 'user_id'
ORDER BY createdAt DESC;

-- 4.2 Obtener pagos pendientes de aprobación
SELECT 
  p.id, u.firstName, u.lastName, p.amount, p.method, 
  a.title, p.createdAt
FROM payments p
JOIN users u ON p.userId = u.id
LEFT JOIN auctions a ON p.auctionId = a.id
WHERE p.status = 'pending'
ORDER BY p.createdAt ASC;

-- 4.3 Obtener pagos aprobados por método
SELECT 
  method, COUNT(*) as totalPayments, SUM(amount) as totalAmount
FROM payments
WHERE status = 'approved'
GROUP BY method;

-- 4.4 Obtener detalles de un pago específico
SELECT * FROM payments WHERE id = 'payment_id';

-- 4.5 Obtener historial de pagos de una subasta
SELECT 
  p.id, u.firstName, u.lastName, p.amount, p.method, 
  p.status, p.createdAt
FROM payments p
JOIN users u ON p.userId = u.id
WHERE p.auctionId = 'auction_id'
ORDER BY p.createdAt DESC;

-- 4.6 Obtener ingresos totales por método
SELECT 
  method, 
  COUNT(*) as totalTransactions,
  SUM(amount) as totalAmount,
  AVG(amount) as averageAmount
FROM payments
WHERE status = 'approved'
GROUP BY method;

-- 4.7 Crear nuevo pago
INSERT INTO payments (id, userId, auctionId, amount, currency, method, 
status, description)
VALUES (
  'payment_uuid',
  'user_id',
  'auction_id',
  55000,
  'ARS',
  'card',
  'pending',
  'Pago por iPhone 15 Pro'
);

-- 4.8 Actualizar estado de pago
UPDATE payments
SET status = 'approved', updatedAt = CURRENT_TIMESTAMP
WHERE id = 'payment_id';

-- 4.9 Obtener pagos fallidos
SELECT 
  id, userId, amount, method, description, createdAt
FROM payments
WHERE status = 'failed'
ORDER BY createdAt DESC;

-- 4.10 Obtener ingresos del último mes
SELECT 
  DATE(createdAt) as date,
  COUNT(*) as transactions,
  SUM(amount) as daily_total
FROM payments
WHERE status = 'approved'
AND createdAt >= datetime('now', '-30 days')
GROUP BY DATE(createdAt)
ORDER BY date DESC;


-- ============================================================================
-- SECCIÓN 5: CONSULTAS DE MÉTODOS DE PAGO
-- ============================================================================

-- 5.1 Obtener métodos de pago de un usuario
SELECT id, type, cardLast4, bankAccount, isDefault
FROM payment_methods
WHERE userId = 'user_id'
ORDER BY isDefault DESC;

-- 5.2 Obtener método de pago por defecto
SELECT * FROM payment_methods
WHERE userId = 'user_id' AND isDefault = 1;

-- 5.3 Crear nuevo método de pago
INSERT INTO payment_methods (id, userId, type, cardLast4, isDefault)
VALUES ('pm_uuid', 'user_id', 'card', '4242', 0);

-- 5.4 Actualizar método por defecto
UPDATE payment_methods
SET isDefault = 0
WHERE userId = 'user_id' AND isDefault = 1;

UPDATE payment_methods
SET isDefault = 1
WHERE id = 'pm_id';

-- 5.5 Eliminar método de pago
DELETE FROM payment_methods WHERE id = 'pm_id';


-- ============================================================================
-- SECCIÓN 6: CONSULTAS DE OBSERVADORES
-- ============================================================================

-- 6.1 Obtener todos los observadores de una subasta
SELECT 
  u.id, u.firstName, u.lastName, u.avatar,
  aw.createdAt as watchedAt
FROM auction_watchers aw
JOIN users u ON aw.userId = u.id
WHERE aw.auctionId = 'auction_id'
ORDER BY aw.createdAt DESC;

-- 6.2 Obtener subastas observadas por un usuario
SELECT 
  a.id, a.title, a.currentPrice, a.endDate,
  aw.createdAt as watchedAt
FROM auction_watchers aw
JOIN auctions a ON aw.auctionId = a.id
WHERE aw.userId = 'user_id' AND a.status = 'active'
ORDER BY a.endDate ASC;

-- 6.3 Contar observadores de una subasta
SELECT COUNT(*) as totalWatchers
FROM auction_watchers
WHERE auctionId = 'auction_id';

-- 6.4 Agregar observador
INSERT INTO auction_watchers (id, auctionId, userId)
VALUES ('aw_uuid', 'auction_id', 'user_id');

-- 6.5 Remover observador
DELETE FROM auction_watchers
WHERE auctionId = 'auction_id' AND userId = 'user_id';

-- 6.6 Verificar si un usuario observa una subasta
SELECT COUNT(*) as isWatching
FROM auction_watchers
WHERE auctionId = 'auction_id' AND userId = 'user_id';


-- ============================================================================
-- SECCIÓN 7: CONSULTAS DE NOTIFICACIONES
-- ============================================================================

-- 7.1 Obtener notificaciones sin leer de un usuario
SELECT id, type, title, message, createdAt
FROM notifications
WHERE userId = 'user_id' AND read = 0
ORDER BY createdAt DESC;

-- 7.2 Obtener todas las notificaciones de un usuario
SELECT id, type, title, message, read, createdAt
FROM notifications
WHERE userId = 'user_id'
ORDER BY createdAt DESC
LIMIT 50;

-- 7.3 Marcar notificación como leída
UPDATE notifications
SET read = 1
WHERE id = 'notification_id';

-- 7.4 Marcar todas las notificaciones como leídas
UPDATE notifications
SET read = 1
WHERE userId = 'user_id' AND read = 0;

-- 7.5 Crear nueva notificación
INSERT INTO notifications (id, userId, type, title, message, data)
VALUES (
  'notif_uuid',
  'user_id',
  'bid_outbid',
  'Tu puja fue superada',
  'Tu puja en iPhone 15 Pro fue superada',
  '{"auctionId": "auction_id", "bidAmount": 55000}'
);

-- 7.6 Contar notificaciones sin leer
SELECT COUNT(*) as unreadCount
FROM notifications
WHERE userId = 'user_id' AND read = 0;


-- ============================================================================
-- SECCIÓN 8: CONSULTAS ANALÍTICAS
-- ============================================================================

-- 8.1 Subastas más activas (más pujas)
SELECT 
  a.id, a.title, a.currentPrice,
  COUNT(b.id) as totalBids,
  COUNT(aw.id) as totalWatchers,
  MAX(b.createdAt) as lastBidTime
FROM auctions a
LEFT JOIN bids b ON a.id = b.auctionId
LEFT JOIN auction_watchers aw ON a.id = aw.auctionId
WHERE a.status = 'active'
GROUP BY a.id
ORDER BY totalBids DESC;

-- 8.2 Usuarios con más pujas
SELECT 
  u.id, u.firstName, u.lastName,
  COUNT(b.id) as totalBids,
  AVG(b.bidAmount) as averageBid,
  MAX(b.bidAmount) as maxBid
FROM users u
LEFT JOIN bids b ON u.id = b.bidderId
GROUP BY u.id
ORDER BY totalBids DESC
LIMIT 10;

-- 8.3 Vendedores más activos
SELECT 
  u.id, u.firstName, u.lastName,
  COUNT(a.id) as totalAuctions,
  SUM(a.currentPrice) as totalRevenue,
  COUNT(DISTINCT b.id) as totalBidsReceived
FROM users u
LEFT JOIN auctions a ON u.id = a.sellerId
LEFT JOIN bids b ON a.id = b.auctionId
WHERE u.role = 'seller'
GROUP BY u.id
ORDER BY totalAuctions DESC;

-- 8.4 Precio promedio de subastas por categoría
SELECT 
  category,
  COUNT(*) as totalAuctions,
  AVG(startPrice) as avgStartPrice,
  AVG(currentPrice) as avgCurrentPrice,
  MAX(currentPrice) as maxPrice
FROM auctions
WHERE status = 'ended'
GROUP BY category
ORDER BY avgCurrentPrice DESC;

-- 8.5 Subastas sin pujas (sin bidders)
SELECT 
  a.id, a.title, a.startPrice, a.createdAt
FROM auctions a
LEFT JOIN bids b ON a.id = b.auctionId
WHERE a.status = 'active'
AND b.id IS NULL
ORDER BY a.createdAt DESC;

-- 8.6 Tasa de conversión (subastas con al menos una puja)
SELECT 
  COUNT(DISTINCT CASE WHEN b.id IS NOT NULL THEN a.id END) as auctionsWithBids,
  COUNT(DISTINCT a.id) as totalAuctions,
  ROUND(
    COUNT(DISTINCT CASE WHEN b.id IS NOT NULL THEN a.id END) * 100.0 / 
    COUNT(DISTINCT a.id),
    2
  ) as conversionRate
FROM auctions a
LEFT JOIN bids b ON a.id = b.auctionId
WHERE a.status = 'active';


-- ============================================================================
-- SECCIÓN 9: CONSULTAS DE REPORTES
-- ============================================================================

-- 9.1 Reporte diario de actividad
SELECT 
  DATE(createdAt) as date,
  COUNT(DISTINCT CASE WHEN u.role = 'user' THEN u.id END) as newUsers,
  COUNT(DISTINCT CASE WHEN a.id IS NOT NULL THEN a.id END) as newAuctions,
  COUNT(DISTINCT b.id) as newBids,
  COUNT(DISTINCT CASE WHEN p.status = 'approved' THEN p.id END) as approvedPayments
FROM users u
LEFT JOIN auctions a ON DATE(a.createdAt) = DATE(u.createdAt)
LEFT JOIN bids b ON DATE(b.createdAt) = DATE(u.createdAt)
LEFT JOIN payments p ON DATE(p.createdAt) = DATE(u.createdAt)
WHERE u.createdAt >= datetime('now', '-30 days')
GROUP BY DATE(u.createdAt)
ORDER BY date DESC;

-- 9.2 Reporte de pagos por método
SELECT 
  method,
  COUNT(*) as totalTransactions,
  SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END) as approvedAmount,
  SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END) as pendingAmount,
  SUM(CASE WHEN status = 'failed' THEN amount ELSE 0 END) as failedAmount
FROM payments
GROUP BY method;

-- 9.3 Comparativa de subastas terminadas
SELECT 
  strftime('%Y-%m', endDate) as month,
  COUNT(*) as totalAuctions,
  AVG(currentPrice) as avgFinalPrice,
  SUM(currentPrice) as totalRevenue,
  AVG(currentPrice - startPrice) as avgPriceIncrease
FROM auctions
WHERE status = 'ended'
GROUP BY strftime('%Y-%m', endDate)
ORDER BY month DESC;

-- 9.4 Usuarios más valiosos (by revenue)
SELECT 
  u.id, u.firstName, u.lastName,
  SUM(p.amount) as totalSpent,
  COUNT(DISTINCT p.id) as totalPayments,
  COUNT(DISTINCT b.id) as totalBids
FROM users u
LEFT JOIN payments p ON u.id = p.userId AND p.status = 'approved'
LEFT JOIN bids b ON u.id = b.bidderId
GROUP BY u.id
ORDER BY totalSpent DESC
LIMIT 20;


-- ============================================================================
-- SECCIÓN 10: LIMPIEZA Y MANTENIMIENTO
-- ============================================================================

-- 10.1 Eliminar subastas canceladas más de 30 días atrás
DELETE FROM auctions
WHERE status = 'cancelled'
AND updatedAt < datetime('now', '-30 days');

-- 10.2 Eliminar pagos fallidos más de 90 días atrás
DELETE FROM payments
WHERE status = 'failed'
AND createdAt < datetime('now', '-90 days');

-- 10.3 Eliminar notificaciones leídas más de 60 días atrás
DELETE FROM notifications
WHERE read = 1
AND createdAt < datetime('now', '-60 days');

-- 10.4 Actualizar subastas expiradas
UPDATE auctions
SET status = 'ended'
WHERE status = 'active' AND endDate <= datetime('now');

-- 10.5 Limpiar datos no usados
-- (ejecutar periódicamente para mantenimiento)
VACUUM;
ANALYZE;


-- ============================================================================
-- FIN DE CONSULTAS
-- ============================================================================
