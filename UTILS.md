# 🚀 Scripts de Utilidad

Este archivo documenta los scripts npm útiles para el desarrollo.

## Instalación

Agrega estos scripts a la raíz `package.json` del proyecto:

```json
{
  "scripts": {
    "install-all": "npm install && cd api-gateway && npm install && cd ../services/users && npm install && cd ../auctions && npm install && cd ../bids && npm install && cd ../payments && npm install && cd ../socket-server && npm install && cd ../../frontend && npm install",
    
    "start:gateway": "cd api-gateway && npm start",
    "start:users": "cd services/users && npm start",
    "start:auctions": "cd services/auctions && npm start",
    "start:bids": "cd services/bids && npm start",
    "start:payments": "cd services/payments && npm start",
    "start:socket": "cd services/socket-server && npm start",
    "start:frontend": "cd frontend && npm run dev",
    
    "dev:gateway": "cd api-gateway && npm run dev",
    "dev:users": "cd services/users && npm run dev",
    "dev:auctions": "cd services/auctions && npm run dev",
    "dev:bids": "cd services/bids && npm run dev",
    "dev:payments": "cd services/payments && npm run dev",
    "dev:socket": "cd services/socket-server && npm run dev",
    
    "docker:build": "docker-compose build",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "docker:logs": "docker-compose logs -f",
    "docker:clean": "docker-compose down -v",
    
    "test": "npm run test:gateway && npm run test:services && npm run test:frontend",
    "test:gateway": "cd api-gateway && npm test",
    "test:services": "cd services/users && npm test && cd ../auctions && npm test && cd ../bids && npm test && cd ../payments && npm test",
    "test:frontend": "cd frontend && npm test",
    
    "lint": "npm run lint:gateway && npm run lint:services && npm run lint:frontend",
    "lint:gateway": "cd api-gateway && npm run lint",
    "lint:services": "cd services/users && npm run lint",
    "lint:frontend": "cd frontend && npm run lint",
    
    "db:backup": "sqlite3 ./data/auction.db '.backup ./backups/auction-backup.db'",
    "db:restore": "sqlite3 ./data/auction.db '.restore ./backups/auction-backup.db'",
    "db:export": "sqlite3 ./data/auction.db '.output ./exports/auctions.csv' '.mode csv' 'SELECT * FROM auctions;'",
    
    "health": "curl -s http://localhost:3001/health && echo '' && curl -s http://localhost:3002/health && echo '' && curl -s http://localhost:3003/health"
  }
}
```

## Uso

### Instalar todo
```bash
npm run install-all
```

### Desarrollar (con hot reload)
```bash
# Terminal 1
npm run dev:gateway

# Terminal 2
npm run dev:users

# Terminal 3
npm run dev:auctions

# Terminal 4
npm run dev:bids

# Terminal 5
npm run dev:payments

# Terminal 6
npm run dev:socket

# Terminal 7
npm run start:frontend
```

### Producción (con Docker)
```bash
# Construir
npm run docker:build

# Iniciar
npm run docker:up

# Ver logs
npm run docker:logs

# Detener
npm run docker:down
```

### Testing
```bash
# Todos los tests
npm test

# Test específico
npm run test:frontend
npm run test:gateway
npm run test:services
```

### Linting
```bash
npm run lint
```

### Base de Datos
```bash
# Backup
npm run db:backup

# Restore
npm run db:restore

# Exportar a CSV
npm run db:export
```

### Health Check
```bash
npm run health
```

---

**Nota:** Asegúrate de crear un `package.json` en la raíz del proyecto con estos scripts.
