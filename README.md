# 🏆 Plataforma de Subastas - Arquitectura de Microservicios

Sistema completo de subastas en línea con arquitectura de microservicios escalable, integración de pagos y comunicación en tiempo real.

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                   Frontend (Next.js + React)                 │
│         - Dashboard de subastas                              │
│         - Sistema de pujas en tiempo real                    │
│         - Pasarela de pago integrada                         │
└────────────────┬────────────────────────────────────────────┘
                 │ HTTP/REST + WebSocket
┌────────────────┴────────────────────────────────────────────┐
│                      API Gateway (Puerto 3001)               │
│              - Enrutamiento de requests                       │
│              - Autenticación centralizada                     │
│              - Rate limiting                                  │
└────┬──────────┬──────────────┬──────────────┬──────────────┘
     │          │              │              │
┌────▼─┐  ┌────▼────┐  ┌─────▼──┐  ┌──────▼──┐
│Users │  │Auctions │  │  Bids  │  │Payments │
│Port  │  │ Port    │  │ Port   │  │ Port    │
│3002  │  │ 3003    │  │ 3004   │  │ 3005    │
└──────┘  └─────────┘  └────────┘  └─────────┘
     │          │              │              │
     └────────┬─────────────────┘              │
              │ WebSocket                     │
         ┌────▼────────┐         ┌────────────┘
         │Socket Server│         │
         │  Port 3006  │         │
         └─────────────┘         │
              │                  │
└──────────────┴──────────────────┘
      SQLite Database (archivo)
```

## 🚀 Características Principales

✨ **Autenticación & Autorización**
- JWT con refresh tokens
- Roles de usuario (Admin, Vendedor, Comprador)
- Validación en API Gateway

📦 **Gestión de Subastas**
- Crear, editar, listar subastas
- Categorización
- Filtros avanzados
- Estado de subasta (Activa, Finalizada, Cancelada)

🔨 **Sistema de Pujas**
- Pujas en tiempo real con WebSocket
- Validación de pujas
- Historial de pujas
- Notificaciones automáticas

💳 **Integración de Pagos**
- MercadoPago (API completa)
- Tarjeta de crédito/débito
- Transferencia bancaria
- Webhoooks para confirmación

🔔 **Comunicación en Tiempo Real**
- Socket.io para actualizaciones vivas
- Notificaciones de pujas
- Cambios de estado de subastas

## 🔧 Requisitos Previos

- Node.js 16+ 
- npm o yarn
- Docker & Docker Compose (opcional)
- SQLite 3
- MercadoPago Access Token

## 🚀 Instalación Rápida

### Opción 1: Con Docker Compose (Recomendado)

```bash
# Clonar el repositorio
git clone <repo>
cd auction-platform-complete

# Copiar y configurar variables de entorno
cp .env.example .env

# Iniciar todos los servicios
docker-compose up -d

# Acceder a la aplicación
# Frontend: http://localhost:3000
# API Gateway: http://localhost:3001
```

### Opción 2: Instalación Manual

```bash
# 1. API Gateway
cd api-gateway
npm install
npm start

# 2. En otra terminal - Users Service
cd services/users
npm install
npm start

# 3. En otra terminal - Auctions Service
cd services/auctions
npm install
npm start

# 4. En otra terminal - Bids Service
cd services/bids
npm install
npm start

# 5. En otra terminal - Payments Service
cd services/payments
npm install
npm start

# 6. En otra terminal - Socket Server
cd services/socket-server
npm install
npm start

# 7. En otra terminal - Frontend
cd frontend
npm install
npm run dev
```

## 📁 Estructura del Proyecto

```
auction-platform-complete/
├── README.md                 # Este archivo
├── docker-compose.yml        # Orquestación de contenedores
├── .env.example              # Variables de entorno
├── .vscode/                  # Configuración VS Code
│   ├── settings.json
│   └── launch.json
├── api-gateway/              # Puerta de entrada
│   ├── package.json
│   ├── server.js
│   ├── middleware/
│   └── Dockerfile
├── services/                 # Microservicios
│   ├── users/               # Gestión de usuarios
│   │   ├── package.json
│   │   ├── server.js
│   │   └── Dockerfile
│   ├── auctions/            # Gestión de subastas
│   │   ├── package.json
│   │   ├── server.js
│   │   └── Dockerfile
│   ├── bids/                # Sistema de pujas
│   │   ├── package.json
│   │   ├── server.js
│   │   └── Dockerfile
│   ├── payments/            # Procesamiento de pagos
│   │   ├── package.json
│   │   ├── server.js
│   │   └── Dockerfile
│   └── socket-server/       # WebSocket tiempo real
│       ├── package.json
│       ├── server.js
│       └── Dockerfile
└── frontend/                 # Aplicación Next.js
    ├── package.json
    ├── next.config.js
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── Dockerfile
    └── src/app/
        ├── layout.tsx
        ├── page.tsx
        └── globals.css
```

## 🔌 Puertos

| Servicio | Puerto | Descripción |
|----------|--------|------------|
| Frontend | 3000 | Aplicación Next.js |
| API Gateway | 3001 | Punto de entrada API |
| Users Service | 3002 | Gestión de usuarios |
| Auctions Service | 3003 | Gestión de subastas |
| Bids Service | 3004 | Sistema de pujas |
| Payments Service | 3005 | Procesamiento de pagos |
| Socket Server | 3006 | WebSocket tiempo real |
| SQLite | - | Base de datos local |

## 🔐 Variables de Entorno

Ver `.env.example` para la lista completa. Configuraciones principales:

```bash
# Base de datos
DB_PATH=./data/auction.db
DATABASE_URL=sqlite:./data/auction.db

# JWT
JWT_SECRET=your_super_secret_key_change_in_production
JWT_EXPIRATION=24h

# MercadoPago
MERCADOPAGO_ACCESS_TOKEN=your_token_here
MERCADOPAGO_PUBLIC_KEY=your_public_key

# URLs
API_GATEWAY_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000
SOCKET_SERVER_URL=http://localhost:3006

# Node Environment
NODE_ENV=development
```

## 📝 APIs Disponibles

### Autenticación
```
POST   /api/auth/register       - Registrar usuario
POST   /api/auth/login          - Iniciar sesión
POST   /api/auth/refresh        - Refrescar token
POST   /api/auth/logout         - Cerrar sesión
```

### Subastas
```
GET    /api/auctions            - Listar subastas
POST   /api/auctions            - Crear subasta
GET    /api/auctions/:id        - Obtener subasta
PUT    /api/auctions/:id        - Actualizar subasta
DELETE /api/auctions/:id        - Eliminar subasta
GET    /api/auctions/:id/bids   - Historial de pujas
```

### Pujas
```
POST   /api/bids                - Realizar puja
GET    /api/bids/auction/:id    - Pujas de subasta
GET    /api/bids/user/:id       - Mis pujas
```

### Pagos
```
POST   /api/payments            - Crear pago
GET    /api/payments/:id        - Obtener estado pago
POST   /api/payments/webhook    - Webhook MercadoPago
```

### Usuarios
```
GET    /api/users/:id           - Obtener perfil
PUT    /api/users/:id           - Actualizar perfil
GET    /api/users/:id/auctions  - Subastas del usuario
GET    /api/users/:id/bids      - Pujas del usuario
```

## 🧪 Testing

```bash
# Tests unitarios
npm test

# Tests de integración
npm run test:integration

# Coverage
npm run test:coverage
```

## 📚 Tecnologías Utilizadas

### Backend
- **Node.js + Express** - Framework de servidor
- **SQLite** - Base de datos
- **Socket.io** - Comunicación en tiempo real
- **JWT** - Autenticación
- **Axios** - Cliente HTTP

### Frontend
- **Next.js 13+** - Framework React
- **TypeScript** - Tipado estático
- **Tailwind CSS** - Estilos
- **Socket.io Client** - Comunicación tiempo real
- **Axios** - Peticiones HTTP

### DevOps
- **Docker** - Contenedores
- **Docker Compose** - Orquestación

## 🤝 Contribuciones

1. Fork el proyecto
2. Crea una rama (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la licencia MIT - ver el archivo LICENSE para más detalles.

## 👤 Soporte

Para soporte, abre un issue en el repositorio o contacta al equipo de desarrollo.

---

**Última actualización:** Abril 2026
