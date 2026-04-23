# 📡 Documentación de API

## Base URL

```
http://localhost:3001/api
```

## Autenticación

Todos los endpoints protegidos requieren un header:
```
Authorization: Bearer <TOKEN>
```

El token se obtiene en `/auth/login` y expires en 24 horas.

---

## 🔐 Autenticación

### POST `/auth/register`
Registrar un nuevo usuario.

**Body:**
```json
{
  "email": "usuario@example.com",
  "password": "password123",
  "firstName": "Juan",
  "lastName": "Pérez"
}
```

**Response (200):**
```json
{
  "message": "Usuario registrado",
  "token": "eyJhbGc...",
  "user": {
    "id": "1234567890",
    "email": "usuario@example.com",
    "firstName": "Juan",
    "lastName": "Pérez"
  }
}
```

---

### POST `/auth/login`
Iniciar sesión.

**Body:**
```json
{
  "email": "usuario@example.com",
  "password": "password123"
}
```

**Response (200):**
```json
{
  "message": "Sesión iniciada",
  "token": "eyJhbGc...",
  "user": {
    "id": "1234567890",
    "email": "usuario@example.com",
    "firstName": "Juan",
    "lastName": "Pérez",
    "role": "user"
  }
}
```

**Errors:**
- `401`: Email o contraseña incorrectos

---

## 👥 Usuarios

### GET `/users/:id`
Obtener perfil de usuario.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Response (200):**
```json
{
  "id": "1234567890",
  "email": "usuario@example.com",
  "firstName": "Juan",
  "lastName": "Pérez",
  "avatar": "https://...",
  "role": "user",
  "createdAt": "2026-04-20T10:00:00Z"
}
```

---

### PUT `/users/:id`
Actualizar perfil de usuario.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Body:**
```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "avatar": "https://..."
}
```

**Response (200):**
```json
{
  "message": "Perfil actualizado"
}
```

---

## 🏛️ Subastas

### GET `/auctions/public`
Listar subastas públicas (sin autenticación).

**Query Parameters:**
- `status` (opcional): active, ended, cancelled
- `category` (opcional): electronics, art, vehicles, etc.

**Response (200):**
```json
[
  {
    "id": "abc123",
    "title": "Laptop Gaming",
    "description": "Laptop de alta gama",
    "category": "electronics",
    "startPrice": 1000,
    "currentPrice": 1250,
    "sellerId": "seller-id",
    "status": "active",
    "startDate": "2026-04-20T10:00:00Z",
    "endDate": "2026-05-20T18:00:00Z",
    "image": "https://...",
    "createdAt": "2026-04-20T09:00:00Z"
  }
]
```

---

### POST `/auctions`
Crear una nueva subasta.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Body:**
```json
{
  "title": "Laptop Gaming",
  "description": "Laptop de alta gama",
  "category": "electronics",
  "startPrice": 1000,
  "endDate": "2026-05-20T18:00:00Z",
  "image": "https://..."
}
```

**Response (200):**
```json
{
  "message": "Subasta creada",
  "auctionId": "abc123"
}
```

**Validation:**
- `title` requerido
- `startPrice` > 0
- `endDate` > ahora

---

### GET `/auctions/:id`
Obtener detalles de una subasta.

**Response (200):**
```json
{
  "id": "abc123",
  "title": "Laptop Gaming",
  "description": "Laptop de alta gama",
  "category": "electronics",
  "startPrice": 1000,
  "currentPrice": 1250,
  "sellerId": "seller-id",
  "status": "active",
  "startDate": "2026-04-20T10:00:00Z",
  "endDate": "2026-05-20T18:00:00Z",
  "image": "https://...",
  "createdAt": "2026-04-20T09:00:00Z",
  "updatedAt": "2026-04-20T12:00:00Z"
}
```

---

### PUT `/auctions/:id`
Actualizar subasta (solo el vendedor).

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Body:**
```json
{
  "title": "Laptop Gaming - Nueva",
  "description": "Laptop de alta gama actualizada",
  "status": "active"
}
```

**Response (200):**
```json
{
  "message": "Subasta actualizada"
}
```

---

### DELETE `/auctions/:id`
Eliminar subasta (solo el vendedor).

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Response (200):**
```json
{
  "message": "Subasta eliminada"
}
```

---

### GET `/auctions/:id/bids`
Obtener historial de pujas.

**Response (200):**
```json
[
  {
    "id": "bid-1",
    "auctionId": "abc123",
    "bidderId": "bidder-id",
    "bidAmount": 1250,
    "createdAt": "2026-04-20T12:00:00Z"
  },
  {
    "id": "bid-2",
    "auctionId": "abc123",
    "bidderId": "another-bidder",
    "bidAmount": 1200,
    "createdAt": "2026-04-20T11:00:00Z"
  }
]
```

---

## 🔨 Pujas

### POST `/bids`
Realizar una puja.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Body:**
```json
{
  "auctionId": "abc123",
  "bidAmount": 1250
}
```

**Response (200):**
```json
{
  "message": "Puja registrada",
  "bidId": "bid-123",
  "bid": {
    "id": "bid-123",
    "auctionId": "abc123",
    "bidderId": "user-id",
    "bidAmount": 1250
  }
}
```

**Validation:**
- `bidAmount` > `currentPrice`
- Subasta activa y no expirada
- Usuario no es el vendedor

**Errors:**
- `400`: La puja debe ser mayor que el precio actual
- `404`: Subasta no encontrada
- `401`: No autorizado

---

### GET `/bids/auction/:auctionId`
Obtener pujas de una subasta.

**Response (200):**
```json
[
  {
    "id": "bid-1",
    "auctionId": "abc123",
    "bidderId": "bidder-1",
    "bidAmount": 1250,
    "createdAt": "2026-04-20T12:00:00Z"
  }
]
```

---

### GET `/bids/user/:userId`
Obtener mis pujas.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Response (200):**
```json
[
  {
    "id": "bid-1",
    "auctionId": "abc123",
    "bidderId": "my-id",
    "bidAmount": 1250,
    "createdAt": "2026-04-20T12:00:00Z"
  }
]
```

---

## 💳 Pagos

### POST `/payments/mercadopago`
Crear pago con MercadoPago.

**Headers:**
```
Authorization: Bearer <TOKEN>
Content-Type: application/json
```

**Body:**
```json
{
  "auctionId": "abc123",
  "amount": 1250,
  "description": "Puja en subasta",
  "email": "usuario@example.com"
}
```

**Response (200):**
```json
{
  "message": "Pago iniciado",
  "paymentId": "pay-123",
  "checkoutUrl": "https://www.mercadopago.com.ar/checkout/abc..."
}
```

---

### POST `/payments/card`
Crear pago con tarjeta de crédito.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Body:**
```json
{
  "auctionId": "abc123",
  "amount": 1250,
  "cardNumber": "4532015112830366",
  "cardholderName": "JUAN PEREZ",
  "expiryDate": "12/25",
  "cvv": "123"
}
```

**Response (200):**
```json
{
  "message": "Pago aprobado",
  "paymentId": "pay-123",
  "status": "approved",
  "cardLast4": "0366"
}
```

---

### POST `/payments/transfer`
Crear pago por transferencia bancaria.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Body:**
```json
{
  "auctionId": "abc123",
  "amount": 1250,
  "bankAccountName": "JUAN PEREZ"
}
```

**Response (200):**
```json
{
  "message": "Instrucciones de transferencia",
  "paymentId": "pay-123",
  "status": "pending",
  "bankDetails": {
    "bankName": "Banco Ejemplo SA",
    "accountNumber": "1234567890",
    "cbu": "0123456789012345678901",
    "alias": "auction.payments.transfer",
    "swift": "BKEXARXX"
  },
  "amount": 1250,
  "instructions": "Por favor realiza una transferencia de $1250 ARS a la cuenta indicada. Referencia: pay-123"
}
```

---

### GET `/payments/:id`
Obtener estado de pago.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Response (200):**
```json
{
  "id": "pay-123",
  "userId": "user-id",
  "auctionId": "abc123",
  "amount": 1250,
  "currency": "ARS",
  "method": "card",
  "status": "approved",
  "cardLast4": "0366",
  "description": "Puja en subasta",
  "createdAt": "2026-04-20T12:00:00Z",
  "updatedAt": "2026-04-20T12:05:00Z"
}
```

---

### GET `/payments`
Listar mis pagos.

**Headers:**
```
Authorization: Bearer <TOKEN>
```

**Response (200):**
```json
[
  {
    "id": "pay-123",
    "userId": "user-id",
    "auctionId": "abc123",
    "amount": 1250,
    "currency": "ARS",
    "method": "card",
    "status": "approved",
    "cardLast4": "0366",
    "createdAt": "2026-04-20T12:00:00Z"
  }
]
```

---

## ⚠️ Códigos de Error

| Código | Mensaje | Descripción |
|--------|---------|------------|
| 400 | Bad Request | Validación fallida |
| 401 | Unauthorized | Token inválido o expirado |
| 403 | Forbidden | No tienes permiso |
| 404 | Not Found | Recurso no encontrado |
| 429 | Too Many Requests | Rate limiting |
| 500 | Internal Server Error | Error del servidor |
| 503 | Service Unavailable | Servicio no disponible |

---

## 🧪 Testing con cURL

### Health Check
```bash
curl http://localhost:3001/health
```

### Registrarse
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test123!",
    "firstName": "Test",
    "lastName": "User"
  }'
```

### Listar subastas públicas
```bash
curl http://localhost:3001/api/auctions/public
```

### Crear subasta (requiere token)
```bash
curl -X POST http://localhost:3001/api/auctions \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Auction",
    "description": "Testing",
    "startPrice": 100,
    "endDate": "2026-12-31T23:59:59Z"
  }'
```

---

**Última actualización:** Abril 2026
