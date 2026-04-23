# 📊 Modelo de Datos - Plataforma de Subastas

## 📖 Descripción General

El modelo de datos está diseñado para una plataforma de subastas en vivo con soporte para múltiples métodos de pago. Utiliza **SQLite3** como base de datos relacional con 7 tablas principales y relaciones bien definidas.

---

## 🗂️ Tablas del Sistema

### 1. **users** - Gestión de Usuarios

Almacena información de todos los usuarios del sistema (compradores y vendedores).

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,                    -- UUID único
  email TEXT UNIQUE NOT NULL,             -- Email único para login
  password TEXT NOT NULL,                 -- Contraseña hasheada (bcryptjs)
  firstName TEXT,                         -- Nombre del usuario
  lastName TEXT,                          -- Apellido del usuario
  avatar TEXT,                            -- URL de foto de perfil
  role TEXT DEFAULT 'user',               -- 'user' | 'seller' | 'admin'
  verified INTEGER DEFAULT 0,             -- 0: No verificado, 1: Verificado
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

**Índices:**
- `PRIMARY KEY (id)` - Búsqueda por ID
- `UNIQUE (email)` - Búsqueda por email en login

**Relaciones:**
- ← auctions (un usuario puede crear muchas subastas)
- ← bids (un usuario puede hacer muchas pujas)
- ← payments (un usuario puede realizar muchos pagos)
- ← payment_methods (un usuario puede guardar múltiples métodos de pago)
- ← auction_watchers (un usuario puede observar muchas subastas)

---

### 2. **auctions** - Gestión de Subastas

Almacena todos los detalles de las subastas activas y finalizadas.

```sql
CREATE TABLE auctions (
  id TEXT PRIMARY KEY,                    -- UUID único
  title TEXT NOT NULL,                    -- Título de la subasta
  description TEXT,                       -- Descripción detallada
  category TEXT,                          -- Categoría: electronics, art, vehicles, etc.
  startPrice REAL NOT NULL,               -- Precio inicial de salida
  currentPrice REAL,                      -- Precio actual (máxima puja)
  sellerId TEXT NOT NULL,                 -- ID del vendedor
  status TEXT DEFAULT 'active',           -- 'active' | 'ended' | 'cancelled'
  startDate DATETIME,                     -- Fecha de inicio
  endDate DATETIME,                       -- Fecha de finalización
  image TEXT,                             -- URL de imagen principal
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sellerId) REFERENCES users(id)
);
```

**Índices:**
- `PRIMARY KEY (id)`
- `FOREIGN KEY (sellerId)` - Búsqueda por vendedor
- `INDEX on status` - Búsqueda rápida de subastas activas

**Estados Posibles:**
- `active` - Subasta en progreso
- `ended` - Subasta finalizada
- `cancelled` - Subasta cancelada

**Relaciones:**
- → users (cada subasta pertenece a un vendedor)
- ← bids (una subasta puede tener muchas pujas)
- ← payments (una subasta puede generar múltiples pagos)
- ← auction_watchers (una subasta puede ser observada por muchos usuarios)

---

### 3. **bids** - Registro de Pujas

Almacena todas las pujas realizadas en cada subasta con auditoría completa.

```sql
CREATE TABLE bids (
  id TEXT PRIMARY KEY,                    -- UUID único de la puja
  auctionId TEXT NOT NULL,                -- ID de la subasta
  bidderId TEXT NOT NULL,                 -- ID del usuario que puja
  bidAmount REAL NOT NULL,                -- Monto de la puja
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (auctionId) REFERENCES auctions(id),
  FOREIGN KEY (bidderId) REFERENCES users(id)
);
```

**Índices:**
- `PRIMARY KEY (id)`
- `INDEX on auctionId` - Búsqueda de pujas por subasta
- `INDEX on bidderId` - Búsqueda de pujas por usuario

**Lógica de Validación:**
- `bidAmount > auctions.currentPrice` - La puja debe ser mayor que el precio actual
- No permite pujas duplicadas del mismo usuario en el mismo instante
- La última puja válida es la ganadora

**Relaciones:**
- → auctions (cada puja pertenece a una subasta)
- → users (cada puja es hecha por un usuario)

---

### 4. **payments** - Historial de Pagos

Registra todas las transacciones de pago con detalles específicos de cada método.

```sql
CREATE TABLE payments (
  id TEXT PRIMARY KEY,                    -- UUID único del pago
  userId TEXT NOT NULL,                   -- ID del usuario que paga
  auctionId TEXT,                         -- ID de la subasta asociada (nullable)
  amount REAL NOT NULL,                   -- Monto pagado
  currency TEXT DEFAULT 'ARS',            -- 'ARS' | 'USD' | etc.
  method TEXT,                            -- 'mercadopago' | 'card' | 'transfer'
  status TEXT DEFAULT 'pending',          -- 'pending' | 'approved' | 'failed'
  mercadopagoId TEXT,                     -- ID de transacción en MercadoPago
  cardLast4 TEXT,                         -- Últimos 4 dígitos de tarjeta
  accountInfo TEXT,                       -- Info bancaria (JSON serializado)
  description TEXT,                       -- Descripción de qué se paga
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

**Índices:**
- `PRIMARY KEY (id)`
- `INDEX on userId` - Búsqueda de pagos por usuario
- `INDEX on status` - Búsqueda rápida de pagos pendientes/aprobados

**Métodos de Pago Soportados:**
1. **MercadoPago** - Integración con plataforma MercadoPago (argentina)
   - Campos: `mercadopagoId`, `description`
   
2. **Tarjeta de Crédito** - Pago directo con tarjeta
   - Campos: `cardLast4` (máximo 4 dígitos por seguridad)
   
3. **Transferencia Bancaria** - Pago por transferencia bancaria
   - Campos: `accountInfo` (JSON con CBU, alias, etc.)

**Estados de Pago:**
- `pending` - Pago en espera de confirmación
- `approved` - Pago aprobado y completado
- `failed` - Pago rechazado o fallido

**Relaciones:**
- → users (cada pago pertenece a un usuario)
- → auctions (un pago puede estar asociado a una subasta)

---

### 5. **payment_methods** - Métodos de Pago Guardados

Permite que los usuarios guarden múltiples métodos de pago para futuras compras.

```sql
CREATE TABLE payment_methods (
  id TEXT PRIMARY KEY,                    -- UUID único
  userId TEXT NOT NULL,                   -- ID del usuario propietario
  type TEXT,                              -- 'card' | 'bank_account'
  cardLast4 TEXT,                         -- Últimos 4 dígitos (solo para tarjetas)
  bankAccount TEXT,                       -- Datos bancarios (para transferencias)
  isDefault INTEGER DEFAULT 0,            -- 1: método por defecto, 0: no
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

**Tipos Soportados:**
- `card` - Tarjeta de crédito/débito
- `bank_account` - Cuenta bancaria

**Relaciones:**
- → users (cada método pertenece a un usuario)

---

### 6. **auction_watchers** - Observadores de Subastas

Registra qué usuarios están observando/siguiendo una subasta para recibir notificaciones en tiempo real.

```sql
CREATE TABLE auction_watchers (
  id TEXT PRIMARY KEY,                    -- UUID único del registro
  auctionId TEXT NOT NULL,                -- ID de la subasta observada
  userId TEXT NOT NULL,                   -- ID del usuario observador
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (auctionId) REFERENCES auctions(id),
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

**Funcionalidad:**
- Cuando un usuario "observa" una subasta, recibe notificaciones en tiempo real
- Las nuevas pujas se envían via WebSocket a todos los observadores
- Cada observador tiene su propia entrada en esta tabla

**Relaciones:**
- → auctions (cada registro vincula a una subasta)
- → users (cada registro vincula a un usuario observador)

---

### 7. **notifications** - Sistema de Notificaciones

Almacena todas las notificaciones del sistema para usuarios.

```sql
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,                    -- UUID único
  userId TEXT NOT NULL,                   -- ID del usuario destinatario
  type TEXT,                              -- 'bid_outbid' | 'auction_ended' | 'payment_confirmed' | etc.
  title TEXT,                             -- Título de la notificación
  message TEXT,                           -- Mensaje detallado
  read INTEGER DEFAULT 0,                 -- 0: no leída, 1: leída
  data TEXT,                              -- Datos adicionales (JSON)
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

**Tipos de Notificaciones:**
- `bid_outbid` - Tu puja fue superada
- `auction_ended` - La subasta que observabas finalizó
- `payment_confirmed` - Tu pago fue confirmado
- `new_bid` - Nueva puja en subasta que observas
- `auction_cancelled` - La subasta fue cancelada

**Relaciones:**
- → users (cada notificación pertenece a un usuario)

---

## 🔗 Diagrama de Relaciones

```
┌─────────────────────────────────────────────────────────────────┐
│                          USERS                                   │
│  (id, email, password, firstName, lastName, role, verified)     │
└──────────────┬──────────────────────┬──────────────┬────────────┘
               │                      │              │
               │ (creador)            │ (comprador)  │ (pagador)
               ↓                      ↓              ↓
        ┌──────────────┐      ┌──────────────┐  ┌─────────────┐
        │  AUCTIONS    │      │     BIDS     │  │  PAYMENTS   │
        │  (id, ...)   │◄─────┤  (id, ...)   │  │  (id, ...)  │
        └──────────────┘      └──────────────┘  └─────────────┘
               │
               │ (observa)
               ↓
        ┌─────────────────────┐
        │ AUCTION_WATCHERS    │
        │ (auctionId, userId) │
        └─────────────────────┘

        ┌──────────────────────┐
        │ PAYMENT_METHODS      │
        │ (userId, type, ...)  │
        └──────────────────────┘

        ┌──────────────────────┐
        │  NOTIFICATIONS       │
        │ (userId, type, ...)  │
        └──────────────────────┘
```

---

## 🚀 Inicialización de la Base de Datos

### Script de Inicialización

Se incluye un script `init-db.js` que:
1. Crea automáticamente todas las tablas
2. Crea los índices necesarios
3. Opcionalmente inserta datos de ejemplo

### Comandos Disponibles

```bash
# Crear base de datos vacía
npm run db:init

# Crear base de datos con datos de ejemplo
npm run db:seed

# Reiniciar completamente (elimina y recrea con datos)
npm run db:reset
```

### Datos de Ejemplo Incluidos

Si ejecutas `npm run db:seed`, se crearán:
- **3 usuarios de ejemplo:**
  - 1 vendedor: seller@example.com
  - 2 compradores: buyer1@example.com, buyer2@example.com
  
- **2 subastas activas:**
  - iPhone 15 Pro ($50,000 - $55,000)
  - MacBook Pro M2 ($80,000 - $92,000)
  
- **3 pujas de ejemplo**
- **2 métodos de pago** (tarjeta y transferencia)
- **2 observadores de subasta**

### Ubicación de la BD

La base de datos se crea en: `./data/auction.db`

---

## 🔐 Consideraciones de Seguridad

### 1. **Contraseñas**
- Las contraseñas se almacenan hasheadas usando **bcryptjs**
- Nunca se transmiten en texto plano
- El hash se realiza en el servidor antes de guardar

### 2. **Tarjetas de Crédito**
- Solo se guardan los últimos 4 dígitos (`cardLast4`)
- Nunca se almacenan números completos de tarjeta
- Los números se procesan a través de MercadoPago (PCI DSS compliant)

### 3. **Integridad Referencial**
- Todas las claves foráneas están definidas
- Las bases de datos relacionan tablas correctamente
- Imposible tener "huérfanos" de datos

### 4. **Auditoría**
- Todos los registros tienen `createdAt` y `updatedAt`
- Historial completo de transacciones en `payments` y `bids`
- Las subastas mantienen estado para auditoría

---

## 📈 Escalabilidad

### Índices para Rendimiento

Los índices están optimizados para:
- **Búsquedas frecuentes:** Usuario, subasta, estado de pago
- **Reportes:** Pujas por subasta, pagos por usuario
- **Filtrados:** Subastas activas, pagos pendientes

### Recomendaciones para Producción

1. **Migración a PostgreSQL** - SQLite es para desarrollo, usar PostgreSQL en producción
2. **Backup automático** - Implementar backups diarios de la BD
3. **Particionamiento** - Dividir tablas grandes por fecha
4. **Monitoreo** - Alertas de crecimiento anormal de datos

---

## 🧪 Consultas Comunes

### Obtener subastas activas
```sql
SELECT * FROM auctions 
WHERE status = 'active' AND endDate > datetime('now')
ORDER BY endDate ASC;
```

### Obtener pujas de una subasta
```sql
SELECT b.id, u.firstName, b.bidAmount, b.createdAt
FROM bids b
JOIN users u ON b.bidderId = u.id
WHERE b.auctionId = ?
ORDER BY b.createdAt DESC;
```

### Obtener histórico de pagos del usuario
```sql
SELECT * FROM payments
WHERE userId = ?
ORDER BY createdAt DESC;
```

### Obtener subastas que observa un usuario
```sql
SELECT a.*
FROM auctions a
JOIN auction_watchers aw ON a.id = aw.auctionId
WHERE aw.userId = ?;
```

### Obtener el ganador de una subasta
```sql
SELECT u.*, b.bidAmount
FROM bids b
JOIN users u ON b.bidderId = u.id
WHERE b.auctionId = ?
ORDER BY b.bidAmount DESC
LIMIT 1;
```

---

## 📝 Versionado del Schema

**Versión:** 1.0.0  
**Fecha:** Abril 2026  
**Estado:** Estable

Cambios futuros se documentarán aquí para mantener control de versiones del schema.

---

## 🤝 Contribuciones

Si necesitas agregar nuevas tablas o campos:
1. Documenta el cambio aquí
2. Actualiza `init-db.js`
3. Crea un script de migración si es necesario
4. Comunica el cambio a todo el equipo

