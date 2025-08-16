# Menuz Backend - API REST para Gestión de Menús Semanales Familiares

Backend API REST desarrollado con **Fastify**, **Prisma ORM** y **TypeScript** para un sistema de planificación de menús semanales grupales/familiares.

## 🎯 ¿Qué es Menuz?

Menuz es una aplicación para **grupos familiares** que permite:

- 👥 **Gestionar grupos familiares** con múltiples miembros
- 📝 **Crear y compartir recetas** dentro del grupo
- 📅 **Planificar menús semanales** con desayuno, comida y cena
- 🍽️ **Asignar recetas específicas** a cada comida del día
- 🔄 **Colaborar en tiempo real** en la planificación familiar

## 🚀 Características Técnicas

- **Framework**: Fastify (alta performance)
- **ORM**: Prisma (type-safe database access)
- **Lenguaje**: TypeScript
- **Base de Datos**: PostgreSQL
- **Autenticación**: JWT con bcrypt
- **Documentación**: Swagger/OpenAPI
- **Seguridad**: CORS, Rate Limiting, Helmet
- **Validación**: JSON Schema
- **Hot Reload**: tsx watch para desarrollo

## 📦 Instalación

### Prerrequisitos

- Node.js 18 o superior
- PostgreSQL
- npm o yarn

### Pasos de instalación

1. **Clonar e instalar dependencias**:
```bash
npm install
```

2. **Configurar variables de entorno**:
```bash
# Crear archivo .env basado en el template
cp .env.template .env

# Para desarrollo rápido, puedes usar la configuración de ejemplo:
cp .env.development .env

# O editar manualmente las variables según tu configuración
nano .env
```

3. **Configurar base de datos**:
```bash
# Generar el cliente de Prisma
npm run db:generate

# Aplicar migraciones
npm run db:migrate

# (Opcional) Ejecutar el seeder para datos de ejemplo
npm run db:seed
```

## 🎯 Scripts disponibles

```bash
# Desarrollo con hot reload
npm run dev

# Compilar TypeScript
npm run build

# Ejecutar en producción
npm start

# Base de datos
npm run db:generate    # Generar cliente Prisma
npm run db:push        # Aplicar esquema sin migraciones
npm run db:migrate     # Crear y aplicar migraciones
npm run db:studio      # Abrir Prisma Studio
npm run db:seed        # Ejecutar datos de ejemplo

# Herramientas
npm run type-check     # Verificar tipos TypeScript
npm run lint           # Ejecutar ESLint
npm run lint:fix       # Corregir errores de ESLint
```

## 🏗️ Estructura del proyecto

```
src/
├── config/              # Configuraciones
│   ├── database.ts      # Cliente Prisma
│   └── environment.ts   # Variables de entorno
├── middleware/          # Middlewares personalizados
│   └── auth.ts          # Autenticación y autorización
├── utils/               # Utilidades
│   ├── auth.ts          # Funciones de autenticación
│   └── jwt.ts           # Manejo de JWT
├── prisma/
│   └── seed.ts          # Datos de ejemplo
├── routes/              # Rutas de la API
│   ├── auth.ts          # Autenticación
│   ├── health.ts        # Health checks
│   ├── users.ts         # Gestión usuarios
│   ├── groups.ts        # Gestión grupos familiares
│   ├── recipes.ts       # Gestión recetas
│   └── weeklyMenus.ts   # Gestión menús semanales
├── types/               # Definiciones TypeScript
│   └── index.ts
├── app.ts               # Configuración Fastify
└── index.ts             # Punto de entrada

prisma/
└── schema.prisma        # Esquema base de datos
```

## 🗄️ Modelo de datos

### Arquitectura del Sistema

```
👤 User (Usuario)
    ↓ (pertenece a)
👥 Group (Grupo Familiar)
    ├── 📝 Recipe[] (Recetas compartidas)
    └── 📅 WeeklyMenu[] (Menús semanales)
         └── 🗓️ DayMenu[] (7 días)
              └── 🍽️ Meal[] (3 comidas/día)
                   └── 📝 Recipe? (receta asignada)
```

### Entidades principales

- **User**: Usuarios con autenticación JWT
  - Sin roles de administrador (sistema colaborativo)
  - Pertenece a un grupo familiar
- **Group**: Grupos familiares independientes
  - Contiene usuarios, recetas y menús semanales
- **Recipe**: Recetas compartidas del grupo
  - Ingredientes en formato JSON flexible
  - Instrucciones de preparación
- **WeeklyMenu**: Menús semanales del grupo
  - Fecha de inicio, nombre descriptivo
  - Solo uno activo por grupo
- **DayMenu**: Día específico del menú (Lunes-Domingo)
  - Fecha exacta del día
- **Meal**: Comida específica (Desayuno/Almuerzo/Cena)
  - Puede tener receta asignada o estar vacía
  - Notas específicas por comida

### Relaciones clave

- `User` → `Group` (muchos a uno)
- `Group` → `Recipe[]` (uno a muchos)
- `Group` → `WeeklyMenu[]` (uno a muchos)
- `WeeklyMenu` → `DayMenu[7]` (uno a muchos)
- `DayMenu` → `Meal[3]` (uno a muchos)
- `Meal` → `Recipe?` (muchos a uno opcional)

## 📡 Endpoints de la API

### 🔐 Autenticación
- `POST /api/auth/register` - Registrar nuevo usuario
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/logout` - Cerrar sesión (requiere auth)
- `POST /api/auth/refresh` - Refrescar token de acceso
- `GET /api/auth/profile` - Obtener perfil del usuario

### ❤️ Health Checks
- `GET /api/health` - Estado del servidor
- `GET /api/health/db` - Estado de la base de datos

### 👥 Gestión de Usuarios
- `GET /api/users/me` - Obtener mi perfil
- `PUT /api/users/me` - Actualizar mi perfil
- `POST /api/users/join-group` - Unirse a un grupo
- `POST /api/users/leave-group` - Salir del grupo actual

### 🏠 Gestión de Grupos Familiares
- `GET /api/groups` - Listar grupos disponibles
- `POST /api/groups` - Crear nuevo grupo familiar
- `GET /api/groups/my-group` - Obtener información de mi grupo
- `PUT /api/groups/my-group` - Actualizar información del grupo
- `DELETE /api/groups/my-group` - Eliminar grupo (solo si eres el único miembro)

### 📝 Gestión de Recetas
- `GET /api/recipes` - Listar recetas del grupo (con búsqueda)
- `GET /api/recipes/:id` - Obtener receta específica
- `POST /api/recipes` - Crear nueva receta
- `PUT /api/recipes/:id` - Actualizar receta
- `DELETE /api/recipes/:id` - Eliminar receta

### 📅 Gestión de Menús Semanales
- `GET /api/weekly-menus` - Listar menús semanales del grupo
- `GET /api/weekly-menus/current` - Obtener menú semanal activo
- `GET /api/weekly-menus/:id` - Obtener menú específico con días y comidas
- `POST /api/weekly-menus` - Crear nuevo menú semanal
- `PATCH /api/weekly-menus/:id/toggle-active` - Activar/desactivar menú
- `PUT /api/weekly-menus/:weeklyMenuId/days/:dayId/meals/:mealId` - Asignar receta a comida
- `DELETE /api/weekly-menus/:id` - Eliminar menú semanal

## 📚 Documentación de la API

Una vez iniciado el servidor, la documentación interactiva estará disponible en:

```
http://localhost:3000/documentation
```

## ⚙️ Variables de entorno

```bash
# Base de datos
DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/menuz_db"

# Servidor
PORT=3000
HOST=0.0.0.0
NODE_ENV=development

# Autenticación
JWT_SECRET="tu_clave_secreta_muy_segura"

# CORS
CORS_ORIGIN="http://localhost:3000"

# Rate Limiting
RATE_LIMIT_MAX=100
RATE_LIMIT_TIMEWINDOW=60000
```

## 🚀 Despliegue

### Desarrollo

```bash
npm run dev
```

El servidor estará disponible en `http://localhost:3000`

### Producción

```bash
# Compilar
npm run build

# Ejecutar
npm start
```

## 🧪 Datos de ejemplo

El proyecto incluye un seeder con datos de ejemplo:

```bash
npm run db:seed
```

**Esto creará:**

### 👥 Grupos familiares:
- **Familia**: 2 miembros

### 👤 Usuarios con credenciales:
- **Ana García**: `admin@menuz.com` / `admin123`
- **María López**: `maria@familia.com` / `user123`

### 📝 Recetas de ejemplo:
- **Familia**: Tortilla Española, Ensalada César, Pasta Carbonara, Tostadas con Aguacate, Pollo al Horno

### 📅 Menú semanal:
- Menú activo para la **Familia** con algunas comidas asignadas

## 🔐 Sistema de Autenticación

La API utiliza **JSON Web Tokens (JWT)** para autenticación:

1. **Registrar usuario**: `POST /api/auth/register`
2. **Login**: `POST /api/auth/login` → Devuelve `accessToken` y `refreshToken`
3. **Usar token**: Incluir en header `Authorization: Bearer <accessToken>`
4. **Refrescar**: `POST /api/auth/refresh` cuando el token expire (15 min)

## 🎯 Flujo de Uso Típico

### 1️⃣ **Registro y Setup Inicial**
```bash
# Registrar usuario
POST /api/auth/register
{
  "email": "usuario@familia.com",
  "password": "mipassword123",
  "name": "Usuario Familia"
}

# Crear grupo familiar
POST /api/groups
{
  "name": "Mi Familia"
}
```

### 2️⃣ **Gestión de Recetas**
```bash
# Crear receta
POST /api/recipes
{
  "name": "Paella Valenciana",
  "description": "Tradicional paella española",
  "instructions": "1. Preparar sofrito...",
  "ingredients": [
    {"name": "Arroz", "quantity": "400", "unit": "gramos"},
    {"name": "Pollo", "quantity": "1", "unit": "entero"}
  ]
}
```

### 3️⃣ **Planificación del Menú**
```bash
# Crear menú semanal
POST /api/weekly-menus
{
  "name": "Menú del 15-21 Enero",
  "startDate": "2024-01-15"
}

# Asignar receta a una comida
PUT /api/weekly-menus/{menuId}/days/{dayId}/meals/{mealId}
{
  "recipeId": "recipe-id-123",
  "notes": "Servir con ensalada"
}
```

### 4️⃣ **Colaboración Familiar**
```bash
# Otros miembros se unen al grupo
POST /api/users/join-group
{
  "groupId": "group-id-456"
}

# Ver menú semanal actual
GET /api/weekly-menus/current
```

## 🔧 Estructura de Datos JSON

### Ingrediente
```json
{
  "name": "Tomate",
  "quantity": "2",
  "unit": "unidades",
  "notes": "Maduros y jugosos"
}
```

### Receta completa
```json
{
  "id": "recipe-123",
  "name": "Gazpacho Andaluz",
  "description": "Sopa fría tradicional",
  "instructions": "1. Pelar tomates...\n2. Triturar...",
  "ingredients": [
    {"name": "Tomate", "quantity": "1", "unit": "kg"},
    {"name": "Pepino", "quantity": "1", "unit": "unidad"}
  ],
  "createdAt": "2024-01-15T10:00:00Z",
  "group": {
    "id": "group-456",
    "name": "Familia López"
  }
}
```

## 🎨 Características del Sistema

### ✅ **Colaborativo**
- Sin roles de administrador
- Todos los miembros del grupo pueden gestionar recetas y menús

### ✅ **Flexible**
- Ingredientes en formato JSON adaptable
- Comidas pueden quedarse sin asignar
- Múltiples menús semanales (histórico)

### ✅ **Intuitivo**
- Estructura semanal automática (Lunes-Domingo)
- Tres comidas por día (Desayuno/Almuerzo/Cena)
- Asignación fácil de recetas a comidas

### ✅ **Seguro**
- Autenticación JWT
- Aislamiento total entre grupos
- Validación completa de datos

## 🔒 Seguridad

- **CORS**: Configurado para orígenes específicos
- **Rate Limiting**: Límite de requests por IP
- **Helmet**: Headers de seguridad HTTP
- **Validación**: Esquemas JSON para todas las rutas
- **Error Handling**: Manejo centralizado de errores

## 🛠️ Desarrollo

### Agregar nuevos endpoints

1. Crear nueva ruta en `src/routes/`
2. Registrar en `src/app.ts`
3. Agregar esquemas de validación
4. Actualizar tipos en `src/types/`

### Modificar base de datos

1. Actualizar `prisma/schema.prisma`
2. Ejecutar `npm run db:migrate`
3. Generar cliente: `npm run db:generate`

## 📝 Licencia

MIT

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:

1. Fork del proyecto
2. Crear branch para tu feature
3. Commit de cambios
4. Push al branch
5. Crear Pull Request
