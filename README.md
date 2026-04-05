# 🏦 BS Financiera API - Demo

API REST para demostración de integración con **Base Financiera Web**. Sistema de autenticación con Firebase, sesiones seguras y gestión de empresas financieras.

> **Estado**: 🟢 **DEMO** - Funciona sin base de datos real gracias a datos mockeados

---

## 🚀 Inicio Rápido

### Requisitos
- **Node.js** 18+ 
- **npm** o **yarn**
- Credenciales Firebase (opcional para demo)

### Instalación

```bash
# Clonar repositorio
git clone https://github.com/NexoLevelUp/Demo-Finan-api.git
cd Demo-Finan-api

# Instalar dependencias
npm install

# Configurar ambiente
cp .env.example .env
```

### Configuración (`.env`)

```env
# Server
NODE_ENV=development
PORT=3800
HOST=localhost

# API
API_PREFIX=bsefinanciera
API_VERSION=v1

# JWT
JWT_SECRET=<tu-secret-aqui>
JWT_EXPIRATION=30m

# Firebase (opcional para demo)
FIREBASE_WEB_API_KEY=<tu-api-key>
```

### Ejecutar Demo

```bash
npm start
```

Servidor levantará en: **http://localhost:3800/bsefinanciera**

---

## 📝 Credenciales Demo

Para probar el sistema sin base de datos:

```
Email:       TestsPortafo@devnexup.com
Contraseña:  DevDemoBaseFinan1
```

---

## 🔌 Endpoints Disponibles

### 🔐 Autenticación

#### Login
```bash
curl -X POST http://localhost:3800/bsefinanciera/auth/login \
  -H "Content-Type: application/json" \
  -H "x-api-token: YvQpVHMdWSDcxhl6lOseBP4EARDy95uc0YStV3mdX4IvAxwP5mMQO8jVtXD6sCv2" \
  -H "x-app-name: bsefinanciera" \
  -H "x-platform: web" \
  -H "x-app-version: 1.0.0" \
  -H "x-client-hash: test-device-123" \
  -d '{
    "email": "TestsPortafo@devnexup.com",
    "password": "DevDemoBaseFinan1"
  }'
```

#### Refresh Token
```bash
curl -X POST http://localhost:3800/bsefinanciera/auth/refresh \
  -H "Content-Type: application/json" \
  -H "x-api-token: YvQpVHMdWSDcxhl6lOseBP4EARDy95uc0YStV3mdX4IvAxwP5mMQO8jVtXD6sCv2" \
  -H "x-app-name: bsefinanciera" \
  -H "x-platform: web" \
  -H "x-app-version: 1.0.0" \
  -H "x-client-hash: test-device-123" \
  -d '{"refreshToken": "abc123..."}'
```

#### Logout
```bash
curl -X POST http://localhost:3800/bsefinanciera/auth/logout \
  -H "Authorization: Bearer <accessToken>" \
  -H "x-api-token: YvQpVHMdWSDcxhl6lOseBP4EARDy95uc0YStV3mdX4IvAxwP5mMQO8jVtXD6sCv2" \
  -H "x-app-name: bsefinanciera" \
  -H "x-platform: web" \
  -H "x-app-version: 1.0.0" \
  -H "x-client-hash: test-device-123"
```

### 📊 Dashboard

#### Obtener Empresas
```bash
curl -X GET "http://localhost:3800/bsefinanciera/empresastatus?empresaId=1&page=1&limit=10" \
  -H "Authorization: Bearer <accessToken>" \
  -H "x-api-token: YvQpVHMdWSDcxhl6lOseBP4EARDy95uc0YStV3mdX4IvAxwP5mMQO8jVtXD6sCv2" \
  -H "x-app-name: bsefinanciera" \
  -H "x-platform: web" \
  -H "x-app-version: 1.0.0" \
  -H "x-client-hash: test-device-123"
```

---

## 📦 Características

### ✅ Implementado en Demo

- ✅ **Autenticación sin BD** - Login demo funcional sin necesidad de PostgreSQL
- ✅ **Tokens JWT** - Generación y validación de access/refresh tokens
- ✅ **Sesiones Simuladas** - Manejo de sesiones sin persistencia
- ✅ **Dashboard Mock** - Datos de empresas mockeados
- ✅ **Logout Seguro** - Invalidación de tokens en demo
- ✅ **Middleware de Seguridad** - Validación de headers y API token

### 🔄 Para Producción (con BD Real)

1. **Conectar PostgreSQL**
   - Actualizar `DATABASE_URL` en `.env`
   - Ejecutar migraciones: `npx prisma migrate deploy`

2. **Configurar Firebase**
   - Crear `firebase-service-account.json`
   - Configurar `FIREBASE_WEB_API_KEY` en `.env`

3. **Crear Usuarios Reales**
   ```bash
   npx prisma db seed
   ```

---

## 🛠️ Desarrollo

### Scripts Disponibles

```bash
# Desarrollo con reload automático
npm run start:dev

# Build para producción
npm run build

# Tests
npm run test

# Linting
npm run lint

# Formatear código
npm run format
```

---

## 🔐 Headers Requeridos

Todos los endpoints requieren estos headers de seguridad:

| Header | Valor | Ejemplo |
|--------|-------|---------|
| `x-api-token` | Token fijo | `YvQpVHMdWSDcxhl...` |
| `x-app-name` | bsefinanciera | `bsefinanciera` |
| `x-platform` | web/ios/android | `web` |
| `x-app-version` | Versión app | `1.0.0` |
| `x-client-hash` | Device fingerprint | `device-123` |

---

## 📚 API Routes

```
POST   /bsefinanciera/auth/login              # Login
POST   /bsefinanciera/auth/refresh            # Refrescar token
POST   /bsefinanciera/auth/logout             # Logout sesión actual
POST   /bsefinanciera/auth/logout-all         # Logout todas las sesiones

GET    /bsefinanciera/empresastatus           # Obtener empresas del usuario
GET    /bsefinanciera/dashboard/stats         # Estadísticas del dashboard
```

---

## ⚠️ Notas Importantes

### Demo Mode
- No requiere base de datos PostgreSQL
- Usa datos mockeados que se retornan automáticamente
- Los tokens se generan en memoria

### Limitaciones
- No persiste datos en BD
- Las sesiones se resetean al reiniciar servidor
- Firebase es opcional (solo para demo avanzado)

---

## 🔗 Conexión con Base Financiera Web

Esta API está diseñada para usarse con **Base Financiera Web**.

### Configuración en Frontend

```typescript
// .env
REACT_APP_API_URL=http://localhost:3800/bsefinanciera
REACT_APP_API_TOKEN=YvQpVHMdWSDcxhl6lOseBP4EARDy95uc0YStV3mdX4IvAxwP5mMQO8jVtXD6sCv2
```

---

## 📝 Licencia

MIT © 2026 NexoLevelUp

---

**Última actualización**: 4 de abril de 2026
