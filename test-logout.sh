#!/bin/bash

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🧪 Test de Logout - BS Financiera API${NC}"
echo "======================================"

# Variables (debes llenar con datos reales)
BASE_URL="http://localhost:3800"
TOKEN="tu-token-aqui"
USER_AGENT="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"

if [ "$TOKEN" = "tu-token-aqui" ]; then
  echo -e "${RED}❌ Por favor, actualiza el TOKEN en este script${NC}"
  echo "1. Haz login en: POST $BASE_URL/auth/login"
  echo "2. Copia el accessToken del response"
  echo "3. Reemplaza 'tu-token-aqui' con el token real"
  exit 1
fi

echo -e "${YELLOW}📝 Información de la prueba:${NC}"
echo "URL: $BASE_URL"
echo "Token: ${TOKEN:0:20}..."
echo "User-Agent: ${USER_AGENT:0:50}..."
echo ""

# Test 1: Logout simple
echo -e "${YELLOW}🔬 Test 1: Logout simple${NC}"
curl -X POST \
  "$BASE_URL/auth/logout" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -H "User-Agent: $USER_AGENT" \
  -w "\nStatus: %{http_code}\n" \
  --silent --show-error
echo ""

# Test 2: Logout de todas las sesiones  
echo -e "${YELLOW}🔬 Test 2: Logout de todas las sesiones${NC}"
curl -X POST \
  "$BASE_URL/auth/logout-all" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -H "User-Agent: $USER_AGENT" \
  -w "\nStatus: %{http_code}\n" \
  --silent --show-error
echo ""

echo -e "${GREEN}✅ Tests completados${NC}"
echo "Verifica los logs del servidor para más detalles"