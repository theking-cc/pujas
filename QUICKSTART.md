# 🚀 Guía de Inicio Rápido - Plataforma de Subastas

## 📋 Requisitos
- Node.js 16+
- npm o yarn
- Docker & Docker Compose (opcional)

## 🔧 Opción 1: Inicio Rápido con Scripts

### 1. Preparar el proyecto
```bash
# Copiar archivo de variables de entorno
cp .env.example .env

# IMPORTANTE: Configurar MercadoPago en .env
# MERCADOPAGO_ACCESS_TOKEN=tu_token_aqui
```

### 2. Instalar dependencias de todos los servicios
```bash
# Ejecutar este script para instalar todo
npm run install-all
```

### 3. Iniciar todos los servicios
```bash
# Terminal 1: API Gateway
npm run start:gateway

# Terminal 2: Users Service
npm run start:users

# Terminal 3: Auctions Service
npm run start:auctions

# Terminal 4: Bids Service
npm run start:bids

# Terminal 5: Payments Service
npm run start:payments

# Terminal 6: Socket Server
npm run start:socket

# Terminal 7: Frontend
npm run start:frontend
```

## 🐳 Opción 2: Inicio Rápido con Docker Compose

```bash
# 1. Preparar variables de entorno
cp .env.example .env

# 2. Construir y ejecutar todos los servicios
docker-compose up -d

# 3. Ver logs
docker-compose logs -f

# 4. Detener servicios
docker-compose down
```

## 📱 Acceso a la Aplicación

Una vez que todo esté en funcionamiento:

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:3001
- **Users Service**: http://localhost:3002
- **Auctions Service**: http://localhost:3003
- **Bids Service**: http://localhost:3004
- **Payments Service**: http://localhost:3005
- **Socket Server**: http://localhost:3006

## 🧪 Pruebas de API

### 1. Registrarse
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "usuario@example.com",
    "password": "password123",
    "firstName": "Juan",
    "lastName": "Pérez"
  }'
```

### 2. Iniciar sesión
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "usuario@example.com",
    "password": "password123"
  }'
```

### 3. Crear subasta
```bash
curl -X POST http://localhost:3001/api/auctions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Laptop Gaming",
    "description": "Laptop de alta gama",
    "category": "electronics",
    "startPrice": 1000,
    "endDate": "2026-05-20T18:00:00Z"
  }'
```

### 4. Listar subastas
```bash
curl http://localhost:3001/api/auctions/public
```

### 5. Realizar puja
```bash
curl -X POST http://localhost:3001/api/bids \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "auctionId": "AUCTION_ID",
    "bidAmount": 1200
  }'
```

### 6. Pago con MercadoPago
```bash
curl -X POST http://localhost:3001/api/payments/mercadopago \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "auctionId": "AUCTION_ID",
    "amount": 1200,
    "description": "Puja en subasta",
    "email": "usuario@example.com"
  }'
```

### 7. Pago con Tarjeta
```bash
curl -X POST http://localhost:3001/api/payments/card \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "auctionId": "AUCTION_ID",
    "amount": 1200,
    "cardNumber": "4532015112830366",
    "cardholderName": "JUAN PEREZ",
    "expiryDate": "12/25",
    "cvv": "123"
  }'
```

### 8. Pago por Transferencia
```bash
curl -X POST http://localhost:3001/api/payments/transfer \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "auctionId": "AUCTION_ID",
    "amount": 1200,
    "bankAccountName": "JUAN PEREZ"
  }'
```

## 🔐 Configuración de MercadoPago

1. Ir a https://www.mercadopago.com.ar/developers
2. Crear una aplicación
3. Obtener el **Access Token**
4. Configurar en el archivo `.env`:
   ```
   MERCADOPAGO_ACCESS_TOKEN=APP_USR_xxxxxxxxxxxxx
   MERCADOPAGO_PUBLIC_KEY=APP_USR_xxxxxxx
   ```

## 📊 Monitorear Servicios

### Estado de servicios
```bash
# Health check de cada servicio
curl http://localhost:3001/health
curl http://localhost:3002/health
curl http://localhost:3003/health
curl http://localhost:3004/health
curl http://localhost:3005/health
curl http://localhost:3006/health
```

### Estadísticas del Socket Server
```bash
curl http://localhost:3006/stats
```

## 🐛 Troubleshooting

### Puerto en uso
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :3000
kill -9 <PID>
```

### Base de datos corrupta
```bash
# Eliminar y recrear
rm -rf ./data/auction.db
```

### Errores de módulos
```bash
# Limpiar e instalar nuevamente
rm -rf node_modules package-lock.json
npm install
```

## 📚 Documentación Adicional

- [API Documentation](./API.md)
- [Database Schema](./DB_SCHEMA.md)
- [Architecture](./ARCHITECTURE.md)

## 🤝 Contribuciones

1. Fork el proyecto
2. Crea una rama (`git checkout -b feature/amazing`)
3. Commit cambios (`git commit -am 'Add amazing feature'`)
4. Push a la rama (`git push origin feature/amazing`)
5. Abre un Pull Request

## 📞 Soporte

Para soporte o preguntas:
- Abre un issue en GitHub
- Contacta a: support@auction-platform.com

---

**¡Listo para comenzar! 🚀**
