# 📊 Diagrama del Modelo de Datos

## Diagrama Entidad-Relación (ER)

```
                           USERS
                      ┌─────────────┐
                      │ id (PK)     │
                      │ email       │
                      │ password    │
                      │ firstName   │
                      │ lastName    │
                      │ role        │
                      │ verified    │
                      └─────────────┘
                            ▲
                  ┌─────────┼─────────┐
                  │         │         │
                  │ (seller)│         │
                  │         │         │
                  ▼         ▼         ▼
            ┌─────────┐  ┌──────┐  ┌──────────┐
            │AUCTIONS │  │ BIDS │  │ PAYMENTS │
            │(id, ..) │  │ (..) │  │  (..)    │
            └─────────┘  └──────┘  └──────────┘
                  │         │
                  │ (observa)
                  ▼
        ┌──────────────────────┐
        │ AUCTION_WATCHERS     │
        │ (auctionId, userId)  │
        └──────────────────────┘

Adicional:
┌─────────────────────┐      ┌──────────────────────┐
│ PAYMENT_METHODS     │      │  NOTIFICATIONS       │
│ (userId, type)      │      │  (userId, type)      │
└─────────────────────┘      └──────────────────────┘
```

## Vista Simplificada de Flujo de Datos

```
┌──────────────────────────────────────────────────────────────┐
│                    FLUJO DE UN USUARIO                        │
└──────────────────────────────────────────────────────────────┘

1. REGISTRO & AUTENTICACIÓN
   users (crear nuevo usuario)
          ↓
          └─→ password hasheada + JWT

2. CREAR SUBASTA (Vendedor)
   auctions (insert)
      ↓
   categories (referencia)

3. REALIZAR PUJA (Comprador)
   bids (insert)
      ↓
      └─→ Valida bidAmount > currentPrice
          └─→ Actualiza auctions.currentPrice
              └─→ Emite WebSocket event

4. OBSERVAR SUBASTA
   auction_watchers (insert)
      ↓
      └─→ Recibe notificaciones en tiempo real

5. PAGAR
   payments (insert)
      ↓
      └─→ Por MercadoPago / Tarjeta / Transferencia
          └─→ Crea notification "payment_confirmed"

6. NOTIFICACIONES
   notifications (insert)
      ↓
      └─→ El usuario las recibe en tiempo real
```

## Flujo de Pujas en Detalle

```
┌─────────────────────────────────────────────────────────────┐
│              CICLO DE VIDA DE UNA PUJA                       │
└─────────────────────────────────────────────────────────────┘

Fase 1: PUJA INICIAL
  ┌──────────────┐
  │ Usuario hace │
  │   POST /bids │
  └──────────────┘
         ↓
  ┌──────────────────────────────────────────────┐
  │ Validar:                                     │
  │ • bidAmount > auctions.currentPrice ✓        │
  │ • auction.status = 'active' ✓                │
  │ • auction.endDate > now ✓                    │
  │ • Usuario != seller ✓                        │
  └──────────────────────────────────────────────┘
         ↓
  ┌──────────────────────────────────────────────┐
  │ Crear bid en tabla bids                      │
  │ Actualizar auctions.currentPrice             │
  └──────────────────────────────────────────────┘
         ↓
  ┌──────────────────────────────────────────────┐
  │ Emitir WebSocket:                            │
  │ • bid:new {bidAmount, bidderName}            │
  │   → A todos los auction_watchers             │
  │ • notification {title, message}              │
  │   → Al usuario superado (bid_outbid)         │
  └──────────────────────────────────────────────┘

Fase 2: SUBASTA FINALIZA
  ┌──────────────────────────────────────────────┐
  │ endDate alcanzado                            │
  │ • status = 'ended'                           │
  │ • Obtener ganador: MAX(bids.bidAmount)       │
  └──────────────────────────────────────────────┘
         ↓
  ┌──────────────────────────────────────────────┐
  │ Notificaciones:                              │
  │ • auction_ended → A todos los watchers       │
  │ • bid_won → Al ganador                       │
  │ • auction_ended → Al vendedor                │
  └──────────────────────────────────────────────┘
         ↓
  ┌──────────────────────────────────────────────┐
  │ Crear payment pendiente para pago            │
  │ Esperar confirmación de pago                 │
  └──────────────────────────────────────────────┘
```

## Diagrama de Tablas Relacionadas

```
                    PRIMARY KEYS & FOREIGN KEYS

users(id) ──┐
            ├──→ auctions(sellerId) FK
            ├──→ bids(bidderId) FK
            ├──→ payments(userId) FK
            ├──→ payment_methods(userId) FK
            ├──→ auction_watchers(userId) FK
            └──→ notifications(userId) FK

auctions(id) ──┐
               ├──→ bids(auctionId) FK
               ├──→ payments(auctionId) FK [nullable]
               └──→ auction_watchers(auctionId) FK
```

## Restricciones de Integridad

```
╔════════════════════════════════════════════════════════════╗
║               CONSTRAINTS & VALIDACIONES                   ║
╠════════════════════════════════════════════════════════════╣
║                                                            ║
║ users:                                                     ║
║   • email: UNIQUE (un email por usuario)                   ║
║   • role: IN ('user', 'seller', 'admin')                   ║
║   • verified: 0 o 1                                        ║
║                                                            ║
║ auctions:                                                  ║
║   • title: NOT NULL (requerido)                            ║
║   • startPrice: > 0                                        ║
║   • status: IN ('active', 'ended', 'cancelled')            ║
║   • endDate > startDate (validar en app)                   ║
║   • sellerId FK → users(id) ON DELETE CASCADE              ║
║                                                            ║
║ bids:                                                      ║
║   • bidAmount: > 0                                         ║
║   • bidAmount > auctions.currentPrice (validar en app)     ║
║   • auctionId FK → auctions(id) ON DELETE CASCADE          ║
║   • bidderId FK → users(id) ON DELETE CASCADE              ║
║                                                            ║
║ payments:                                                  ║
║   • amount: > 0                                            ║
║   • method: IN ('mercadopago', 'card', 'transfer')         ║
║   • status: IN ('pending', 'approved', 'failed')           ║
║   • userId FK → users(id) ON DELETE CASCADE                ║
║   • auctionId FK → auctions(id) ON DELETE SET NULL         ║
║                                                            ║
║ auction_watchers:                                          ║
║   • UNIQUE (auctionId, userId)                             ║
║     (un usuario no puede observar 2x la misma subasta)     ║
║   • auctionId FK → auctions(id) ON DELETE CASCADE          ║
║   • userId FK → users(id) ON DELETE CASCADE                ║
║                                                            ║
║ notifications:                                             ║
║   • userId FK → users(id) ON DELETE CASCADE                ║
║   • read: 0 (no leída) o 1 (leída)                         ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
```

## Tabla Comparativa de Métodos de Pago

```
┌──────────────┬──────────────┬──────────────┬──────────────┐
│  Característica  │ MercadoPago  │  Tarjeta │  Transferencia│
├──────────────┼──────────────┼──────────────┼──────────────┤
│ Campo        │ mercadopagoId│  cardLast4  │ accountInfo  │
│ Seguridad    │ ⭐⭐⭐⭐⭐    │ ⭐⭐⭐⭐     │ ⭐⭐⭐       │
│ Velocidad    │ Inmediata    │ Inmediata   │ 1-2 días     │
│ Comisión     │ 2.99% + $0.3 │ Integrada   │ Bancaria     │
│ Reversible   │ Sí (14 días) │ Sí (Débito) │ No           │
│ Implementación│ SDK oficial │ Simulada    │ Generador    │
└──────────────┴──────────────┴──────────────┴──────────────┘
```

## Índices para Rendimiento

```
┌─────────────────────────────────────────────────────────────┐
│                        ÍNDICES CREADOS                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ users:                                                      │
│   • idx_users_email         (búsqueda por email en login)   │
│   • idx_users_role          (filtrado por rol)              │
│   • idx_users_createdAt     (reportes de nuevos usuarios)   │
│                                                             │
│ auctions:                                                   │
│   • idx_auctions_sellerId   (subastas de un vendedor)       │
│   • idx_auctions_status     (subastas activas)              │
│   • idx_auctions_category   (filtrado por categoría)        │
│   • idx_auctions_endDate    (subastas próximas a terminar) │
│   • idx_auctions_createdAt  (subastas recientes)            │
│                                                             │
│ bids:                                                       │
│   • idx_bids_auctionId      (pujas de una subasta)          │
│   • idx_bids_bidderId       (pujas de un usuario)           │
│   • idx_bids_auctionId_createdAt (pujas ordenadas)          │
│   • idx_bids_createdAt      (actividad reciente)            │
│                                                             │
│ payments:                                                   │
│   • idx_payments_userId     (historial de un usuario)       │
│   • idx_payments_status     (pagos pendientes)              │
│   • idx_payments_method     (pagos por método)              │
│   • idx_payments_createdAt  (transacciones recientes)       │
│                                                             │
│ auction_watchers:                                           │
│   • idx_auction_watchers_userId     (subastas observadas)   │
│   • idx_auction_watchers_auctionId  (observadores)          │
│                                                             │
│ notifications:                                              │
│   • idx_notifications_userId        (notificaciones usuario)│
│   • idx_notifications_read          (no leídas)             │
│   • idx_notifications_createdAt     (recientes)             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Vistas Disponibles

```
┌──────────────────────────────────────────────────────────────┐
│                     VISTAS SQL ÚTILES                         │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│ 1. active_auctions                                           │
│    └─ Subastas activas con info del vendedor y estadísticas │
│                                                              │
│ 2. user_won_auctions                                         │
│    └─ Subastas ganadas por cada usuario                      │
│                                                              │
│ 3. user_transactions                                         │
│    └─ Historial de transacciones de pago por usuario         │
│                                                              │
│ 4. auction_statistics                                        │
│    └─ Estadísticas completas de subastas activas             │
│       (precio, pujas, watchers, tiempo restante)             │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

## Triggers Automáticos

```
┌──────────────────────────────────────────────────────────────┐
│                    TRIGGERS DEFINIDOS                         │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│ update_auctions_timestamp                                    │
│   Evento: AFTER UPDATE on auctions                           │
│   Acción: Actualiza auctions.updatedAt = NOW()               │
│                                                              │
│ update_payments_timestamp                                    │
│   Evento: AFTER UPDATE on payments                           │
│   Acción: Actualiza payments.updatedAt = NOW()               │
│                                                              │
│ update_users_timestamp                                       │
│   Evento: AFTER UPDATE on users                              │
│   Acción: Actualiza users.updatedAt = NOW()                  │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

## Datos de Referencia (Categorías)

```
┌──────────┬──────────────┬────────────────────────────────┐
│   ID     │     Nombre   │       Descripción             │
├──────────┼──────────────┼────────────────────────────────┤
│ electronics │ Electrónica │ Computadoras, teléfonos, ... │
│ art      │ Arte         │ Pinturas, esculturas, ...    │
│ vehicles │ Vehículos    │ Autos, motos, repuestos, ... │
│ jewelry  │ Joyería      │ Anillos, collares, pulseras  │
│ collectib│ Coleccionab. │ Figuras, monedas, tarjetas   │
│ furniture│ Muebles      │ Mesas, sillas, decoración    │
│ books    │ Libros       │ Novelas, educativos, raros   │
│ sports   │ Deportes     │ Equipamiento deportivo       │
└──────────┴──────────────┴────────────────────────────────┘
```

---

**Generado:** Abril 2026  
**Compatibilidad:** SQLite3, PostgreSQL, MySQL  
**Estado:** Producción

