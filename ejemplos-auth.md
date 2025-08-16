# 🔐 Ejemplos de Autenticación - Menuz API

Este documento contiene ejemplos prácticos de cómo usar la autenticación en la API.

## 📋 Índice

1. [Registro de Usuario](#registro-de-usuario)
2. [Login](#login)
3. [Usando el Token de Acceso](#usando-el-token-de-acceso)
4. [Refrescar Token](#refrescar-token)
5. [Obtener Perfil](#obtener-perfil)
6. [Logout](#logout)
7. [Ejemplos con diferentes Roles](#ejemplos-con-diferentes-roles)

---

## 1. Registro de Usuario

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "nuevo@usuario.com",
    "password": "mipassword123",
    "name": "Nuevo Usuario"
  }'
```

**Respuesta exitosa (201):**
```json
{
  "user": {
    "id": "clx1234567890",
    "email": "nuevo@usuario.com",
    "name": "Nuevo Usuario",
    "role": "USER",
    "createdAt": "2024-01-15T10:30:00.000Z"
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Usuario registrado exitosamente"
}
```

---

## 2. Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@menuz.com",
    "password": "admin123"
  }'
```

**Respuesta exitosa (200):**
```json
{
  "user": {
    "id": "clx0987654321",
    "email": "admin@menuz.com",
    "name": "Administrador",
    "role": "ADMIN",
    "createdAt": "2024-01-10T08:00:00.000Z"
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Login exitoso"
}
```

---

## 3. Usando el Token de Acceso

Una vez que tengas el `accessToken`, inclúyelo en el header `Authorization` de tus requests:

### Obtener lista de usuarios (solo admin)
```bash
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Crear un restaurante
```bash
curl -X POST http://localhost:3000/api/restaurants \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -d '{
    "name": "Mi Nuevo Restaurante",
    "description": "Descripción del restaurante",
    "address": "Calle Principal 123",
    "phone": "+34 666 777 888",
    "email": "info@mirestaurante.com",
    "ownerId": "clx1234567890"
  }'
```

---

## 4. Refrescar Token

Cuando el `accessToken` expire (cada 15 minutos), usa el `refreshToken`:

```bash
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }'
```

**Respuesta exitosa (200):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "message": "Token refrescado exitosamente"
}
```

---

## 5. Obtener Perfil

```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Respuesta exitosa (200):**
```json
{
  "user": {
    "id": "clx1234567890",
    "email": "usuario@ejemplo.com",
    "name": "Usuario Ejemplo",
    "role": "USER",
    "isActive": true,
    "lastLoginAt": "2024-01-15T10:35:00.000Z",
    "createdAt": "2024-01-10T08:00:00.000Z",
    "updatedAt": "2024-01-15T10:35:00.000Z"
  }
}
```

---

## 6. Logout

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

**Respuesta exitosa (200):**
```json
{
  "message": "Logout exitoso"
}
```

---

## 7. Ejemplos con diferentes Roles

### Como USER - Crear restaurante para sí mismo ✅
```bash
curl -X POST http://localhost:3000/api/restaurants \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [USER_TOKEN]" \
  -d '{
    "name": "Mi Restaurante",
    "ownerId": "[MI_USER_ID]"
  }'
```

### Como USER - Intentar crear restaurante para otro (❌ Error 403)
```bash
curl -X POST http://localhost:3000/api/restaurants \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer [USER_TOKEN]" \
  -d '{
    "name": "Restaurante Ajeno",
    "ownerId": "[OTRO_USER_ID]"
  }'
```

### Como ADMIN - Listar todos los usuarios ✅
```bash
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer [ADMIN_TOKEN]"
```

### Como USER - Intentar listar usuarios (❌ Error 403)
```bash
curl -X GET http://localhost:3000/api/users \
  -H "Authorization: Bearer [USER_TOKEN]"
```

---

## 📝 Manejo de Errores Comunes

### Token expirado (401)
```json
{
  "error": "Unauthorized",
  "message": "Token inválido o expirado"
}
```
**Solución**: Usar el `refreshToken` para obtener un nuevo `accessToken`.

### Sin permisos (403)
```json
{
  "error": "Forbidden",
  "message": "No tienes permisos para acceder a este recurso"
}
```
**Solución**: Verificar que el rol del usuario permite la acción.

### Credenciales inválidas (401)
```json
{
  "error": "Unauthorized",
  "message": "Credenciales inválidas"
}
```
**Solución**: Verificar email y contraseña.

### Email ya registrado (400)
```json
{
  "error": "Validation Error",
  "message": "El email ya está registrado"
}
```
**Solución**: Usar un email diferente o hacer login si ya tienes cuenta.

---

## 🔧 Tips para Desarrollo

### Postman / Insomnia
1. Crea una variable de entorno para el `accessToken`
2. Configura el header `Authorization: Bearer {{accessToken}}`
3. Automatiza el refresh del token cuando expire

### JavaScript / Frontend
```javascript
// Ejemplo con fetch
const response = await fetch('/api/restaurants', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
  },
  body: JSON.stringify({
    name: 'Mi Restaurante',
    ownerId: userId
  })
});

if (response.status === 401) {
  // Token expirado, refrescar
  await refreshAccessToken();
  // Reintentar la petición
}
```

### Axios Interceptor
```javascript
// Interceptor para agregar token automáticamente
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar token expirado
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await refreshAccessToken();
      return axios.request(error.config);
    }
    return Promise.reject(error);
  }
);
```

---

## 📚 Usuarios de Prueba

Después de ejecutar `npm run db:seed`, tienes estos usuarios disponibles:

| Email | Contraseña | Rol | Descripción |
|-------|------------|-----|-------------|
| `admin@menuz.com` | `admin123` | `ADMIN` | Puede gestionar todos los usuarios y restaurantes |
| `restaurante@ejemplo.com` | `user123` | `USER` | Solo puede gestionar sus propios restaurantes |

¡Usa estos usuarios para probar la funcionalidad de autenticación! 🚀
