# 🏗️ Arquitectura del Sistema

## Diagrama de Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                      FRONTEND LAYER                             │
│              Next.js 13 + React + Tailwind CSS                  │
│         (http://localhost:3000)                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │  Dashboard   │  │  Auctions    │  │  Payments    │          │
│  │  Profile     │  │  Bidding     │  │  History     │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────┬──────────────────────────────────────────┘
                      │ HTTP/REST + WebSocket
                      │
┌─────────────────────▼──────────────────────────────────────────┐
│                   API GATEWAY                                   │
│         (Express.js - Port 3001)                                │
│  ┌────────────────────────────────────────────────────────┐    │
│  │ • Request Routing                                      │    │
│  │ • Authentication/Authorization (JWT)                  │    │
│  │ • Rate Limiting                                        │    │
│  │ • CORS Handling                                        │    │
│  │ • Request/Response Logging                            │    │
│  └────────────────────────────────────────────────────────┘    │
└─────────────────────┬──────────────────────────────────────────┘
     ┌────────────────┼────────────────┬────────────────┐
     │                │                │                │
     ▼                ▼                ▼                ▼
┌──────────┐  ┌──────────────┐  ┌──────────┐  ┌─────────────┐
│  USERS   │  │  AUCTIONS    │  │  BIDS    │  │  PAYMENTS   │
│  SERVICE │  │  SERVICE     │  │ SERVICE  │  │  SERVICE    │
│ (3002)   │  │   (3003)     │  │ (3004)   │  │   (3005)    │
│          │  │              │  │          │  │             │
│ ─────────│  │─────────────│  │─────────│  │──────────── │
│ • Auth   │  │ • CRUD      │  │ • Bids  │  │ • MP        │
│ • Users  │  │ • Categories│  │ • Valid │  │ • Cards     │
│ • Roles  │  │ • Search    │  │ • History│  │ • Transfer  │
│ • Profile│  │ • Watchlist │  │ • Events │  │ • Webhooks  │
│ • Verify │  │ • Filters   │  │ • Real   │  │ • Status    │
│          │  │            │  │  time   │  │             │
└──────────┘  └──────────────┘  └──────────┘  └─────────────┘
     │                │                │                │
     └────────────────┼────────────────┴────────────────┘
                      │ (Internal Service Communication)
     ┌────────────────┴────────────────┐
     │                                 │
     ▼                                 ▼
┌──────────────────┐          ┌──────────────────┐
│  SOCKET SERVER   │          │   SQLITE3 DB     │
│   (3006)         │          │  (./data/)       │
│                  │          │                  │
│ • WebSocket      │          │ • Persistence   │
│ • Real-time      │          │ • ACID           │
│ • Notifications  │          │ • Transactions   │
│ • Live Updates   │          │                  │
│ • Chat           │          │                  │
└──────────────────┘          └──────────────────┘
```

## Flujos de Datos Principales

### 1. Registro y Autenticación
```
Usuario
   │
   ▼ Completa Formulario
Frontend (Register Form)
   │
   ▼ POST /api/auth/register
API Gateway
   │
   ▼ Valida Input
Users Service
   │
   ├─ Hash Password (bcryptjs)
   ├─ Guarda en SQLite
   │
   ▼ Genera JWT Token
   │ (userId, email, role, exp)
   │
   ▼ Retorna a Frontend
Frontend → Guarda Token en localStorage
```

### 2. Crear Subasta
```
Usuario (Seller)
   │
   ▼ Completa formulario
Frontend
   │
   ▼ POST /api/auctions
API Gateway
   │
   ▼ Verifica JWT
Users Service (via API Gateway)
   │
   ▼ Autoriza (Is Seller?)
Auctions Service
   │
   ├─ Valida datos
   ├─ Genera UUID
   ├─ Guarda en SQLite
   │
   ▼ Emite evento
Socket Server (emitir a browsers del seller)
   │
   ▼ Actualiza lista en Frontend
```

### 3. Sistema de Pujas
```
Usuario (Bidder)
   │
   ▼ Ingresa monto
Frontend (Auction Page)
   │
   ▼ POST /api/bids
API Gateway
   │
   ▼ Verifica JWT
Bids Service
   │
   ├─ Valida puja > precio actual
   ├─ Guarda en SQLite
   ├─ Actualiza currentPrice en Auctions
   │
   ▼ Emite evento bid:new
Socket Server
   │
   ▼ Broadcast a todos los observadores
   │ (en tiempo real)
   │
   ├─ Frontend A (Actualiza precio)
   ├─ Frontend B (Notificación de nueva puja)
   └─ Frontend C (Chat del subastero)
```

### 4. Procesamiento de Pagos
```
Usuario (Después de ganar)
   │
   ▼ Selecciona método de pago
Frontend (Checkout)
   │
   ├─ MercadoPago
   │  ├─ POST /api/payments/mercadopago
   │  └─ Redirige a Checkout MP
   │
   ├─ Tarjeta de Crédito
   │  └─ POST /api/payments/card
   │
   └─ Transferencia Bancaria
      └─ POST /api/payments/transfer
            │
            ▼
        Payments Service
            │
            ├─ Valida datos de pago
            ├─ Procesa transacción
            ├─ Guarda en SQLite
            │
            ▼ (Si es MP)
            │ Crea Preference
            │
            ▼ MercadoPago API
            │ (Procesa pago real)
            │
            ▼ Webhook Notification
            │ POST /api/payments/webhook
            │
            ▼ Payments Service
            ├─ Verifica firma webhook
            ├─ Actualiza status
            ├─ Emite evento a Socket
            │
            ▼ Notifica al Frontend
```

## Comunicación Entre Servicios

### A. Síncrona (HTTP)
```
API Gateway ──HTTP──► Microservicio
                      └──► Retorna respuesta

Ejemplo: GET /api/users/:id
→ API Gateway → Users Service → SQLite → Response
```

### B. Asíncrona (WebSocket)
```
Socket Server ◄─────► Frontend (Cliente)
     │
     ├─ Eventos emitidos por servicios
     ├─ Broadcast a múltiples clientes
     └─ Actualizaciones en tiempo real

Ejemplo: Nueva puja
Bids Service → Socket Server → Emite a auctionId room
→ Todos los clientes en esa sala reciben actualización
```

### C. Colas de Eventos (Futuro)
```
Servicio A ──► Event Queue (Redis/RabbitMQ)
                      │
                      ├─► Servicio B
                      ├─► Servicio C
                      └─► Servicio D
```

## Escalabilidad

### Horizontal Scaling
```
Load Balancer (Nginx)
     │
     ├─ Gateway 1 (3001)
     ├─ Gateway 2 (3001)
     └─ Gateway 3 (3001)
            │
            ├─ Users 1,2,3 (3002-X)
            ├─ Auctions 1,2,3 (3003-X)
            ├─ Bids 1,2,3 (3004-X)
            ├─ Payments 1,2,3 (3005-X)
            └─ Socket 1,2,3 (3006-X)
                    │
                    └─ Shared SQLite
                    (O PostgreSQL para prod)
```

### Base de Datos
```
Desarrollo:  SQLite (Simple, sin dependencias)
             └─ ./data/auction.db

Producción:  PostgreSQL (Escalable)
             ├─ Replicas
             ├─ Backups
             └─ Clustering
```

## Seguridad

### Capas
```
1. Frontend
   └─ HTTPS/TLS
   └─ Token almacenado seguro (localStorage)

2. API Gateway
   ├─ Rate Limiting
   ├─ CORS
   └─ JWT Validation

3. Microservicios
   ├─ JWT Verification
   ├─ Input Validation
   ├─ SQL Injection Prevention (Prepared Statements)
   └─ Authorization (Role-based)

4. Base de Datos
   ├─ Encrypted connections
   ├─ User permissions
   └─ Backups encriptados
```

## Deployment

### Docker Compose (Desarrollo)
```bash
docker-compose up -d
# Todos los servicios en contenedores
# Volumen compartido para SQLite
```

### Kubernetes (Producción)
```yaml
Deployment:
  - API Gateway (3 replicas)
  - Users Service (2 replicas)
  - Auctions Service (3 replicas)
  - Bids Service (3 replicas)
  - Payments Service (2 replicas)
  - Socket Server (2 replicas)
  
Service:
  - LoadBalancer API
  - ClusterIP Services
  
Volumes:
  - PersistentVolume para BD
  - ConfigMaps para config
  - Secrets para credenciales
```

## Monitoreo

### Métricas
```
• Latencia de respuesta
• Errores por servicio
• Uso de CPU/Memoria
• Conexiones activas
• Requests por segundo
• Transacciones de pago
```

### Logs
```
API Gateway ──► ELK Stack
Users Service ──► (Elasticsearch)
Auctions Service ──► (Logstash)
Bids Service ──► (Kibana)
Payments Service ──►
Socket Server ──►
```

---

**Última actualización:** Abril 2026
