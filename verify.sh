#!/bin/bash

# 🏆 Plataforma de Subastas - Script de Verificación

echo "═══════════════════════════════════════════════════════════════"
echo "🏆 PLATAFORMA DE SUBASTAS - VERIFICACIÓN DEL PROYECTO"
echo "═══════════════════════════════════════════════════════════════"
echo ""

# Colores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Verificar directorios
echo -e "${YELLOW}📁 Verificando estructura de directorios...${NC}"
echo ""

DIRS=(
  "api-gateway"
  "services/users"
  "services/auctions"
  "services/bids"
  "services/payments"
  "services/socket-server"
  "frontend/src/app"
  ".vscode"
)

for dir in "${DIRS[@]}"; do
  if [ -d "$dir" ]; then
    echo -e "${GREEN}✓${NC} $dir"
  else
    echo -e "${RED}✗${NC} $dir (NO ENCONTRADO)"
  fi
done

echo ""
echo -e "${YELLOW}📄 Verificando archivos de configuración...${NC}"
echo ""

FILES=(
  "README.md"
  "QUICKSTART.md"
  "API.md"
  "ARCHITECTURE.md"
  "DB_SCHEMA.md"
  ".env.example"
  "docker-compose.yml"
  "package.json"
)

for file in "${FILES[@]}"; do
  if [ -f "$file" ]; then
    echo -e "${GREEN}✓${NC} $file"
  else
    echo -e "${RED}✗${NC} $file (NO ENCONTRADO)"
  fi
done

echo ""
echo -e "${YELLOW}🔧 Verificando archivos de servicios...${NC}"
echo ""

SERVICES=(
  "api-gateway/server.js"
  "services/users/server.js"
  "services/auctions/server.js"
  "services/bids/server.js"
  "services/payments/server.js"
  "services/socket-server/server.js"
  "frontend/src/app/page.tsx"
)

for service in "${SERVICES[@]}"; do
  if [ -f "$service" ]; then
    echo -e "${GREEN}✓${NC} $service"
  else
    echo -e "${RED}✗${NC} $service (NO ENCONTRADO)"
  fi
done

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo -e "${GREEN}✓ Verificación completada${NC}"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "📖 Lee la documentación:"
echo "   - WELCOME.md para una bienvenida"
echo "   - QUICKSTART.md para empezar rápido"
echo "   - README.md para descripción general"
echo ""
echo "🚀 Para iniciar:"
echo "   1. cp .env.example .env"
echo "   2. npm run install-all"
echo "   3. Abre 7 terminales y ejecuta npm run start:*"
echo ""
