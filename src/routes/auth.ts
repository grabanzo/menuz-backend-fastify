import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../config/database';
import { hashPassword, verifyPassword, isValidEmail, isValidPassword } from '../utils/auth';
import { generateTokens, verifyRefreshToken, refreshAccessToken } from '../utils/jwt';
import { authenticate } from '../middleware/auth';

// Esquemas de validación
const registerSchema = {
  type: 'object',
  required: ['email', 'password'],
  properties: {
    email: { type: 'string', format: 'email' },
    password: { type: 'string', minLength: 6, maxLength: 128 },
    name: { type: 'string', minLength: 1, maxLength: 100 },
  },
  additionalProperties: false,
} as const;

const loginSchema = {
  type: 'object',
  required: ['email', 'password'],
  properties: {
    email: { type: 'string', format: 'email' },
    password: { type: 'string', minLength: 1 },
  },
  additionalProperties: false,
} as const;

const refreshTokenSchema = {
  type: 'object',
  required: ['refreshToken'],
  properties: {
    refreshToken: { type: 'string' },
  },
  additionalProperties: false,
} as const;

const authResponseSchema = {
  type: 'object',
  properties: {
    user: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        email: { type: 'string' },
        name: { type: ['string', 'null'] },
        role: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
      },
    },
    tokens: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        refreshToken: { type: 'string' },
      },
    },
    message: { type: 'string' },
  },
} as const;

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  // Registrar usuario
  fastify.post('/register', {
    schema: {
      tags: ['auth'],
      summary: 'Registrar nuevo usuario',
      description: 'Crea una nueva cuenta de usuario',
      body: registerSchema,
      response: {
        201: authResponseSchema,
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    const { email, password, name } = request.body as {
      email: string;
      password: string;
      name?: string;
    };

    try {
      // Validar email
      if (!isValidEmail(email)) {
        // Status removed for compatibility
        return {
          error: 'Validation Error',
          message: 'Formato de email inválido',
        };
      }

      // Validar contraseña
      const passwordValidation = isValidPassword(password);
      if (!passwordValidation.isValid) {
        // Status removed for compatibility
        return {
          error: 'Validation Error',
          message: passwordValidation.message,
        };
      }

      // Verificar si el usuario ya existe
      const existingUser = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
      });

      if (existingUser) {
        // Status removed for compatibility
        return {
          error: 'Validation Error',
          message: 'El email ya está registrado',
        };
      }

      // Hash de la contraseña
      const hashedPassword = await hashPassword(password);

      // Crear usuario
      const user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          password: hashedPassword,
          name: name || null,
        },
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          createdAt: true,
          group: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      // Generar tokens
      const tokens = await generateTokens(fastify, {
        userId: user.id,
        email: user.email,
      });

      // Guardar refresh token en la base de datos
      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });

      // Status removed for compatibility
      return {
        user,
        tokens,
        message: 'Usuario registrado exitosamente',
      };
    } catch (error) {
      request.log.error(error, 'Error en registro de usuario');
      throw error;
    }
  });

  // Login de usuario
  fastify.post('/login', {
    schema: {
      tags: ['auth'],
      summary: 'Iniciar sesión',
      description: 'Autentica un usuario y devuelve tokens',
      body: loginSchema,
      response: {
        200: authResponseSchema,
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    const { email, password } = request.body as {
      email: string;
      password: string;
    };

    try {
      // Buscar usuario
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
        include: {
          group: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!user) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'Credenciales inválidas',
        };
      }

      // Verificar que el usuario esté activo
      if (!user.isActive) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'Usuario inactivo',
        };
      }

      // Verificar contraseña
      const isPasswordValid = await verifyPassword(password, user.password);
      if (!isPasswordValid) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'Credenciales inválidas',
        };
      }

      // Generar tokens
      const tokens = await generateTokens(fastify, {
        userId: user.id,
        email: user.email,
      });

      // Actualizar último login y refresh token
      await prisma.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: new Date(),
          refreshToken: tokens.refreshToken,
        },
      });

      // Preparar respuesta sin contraseña
      const userResponse = {
        id: user.id,
        email: user.email,
        name: user.name,
        isActive: user.isActive,
        createdAt: user.createdAt,
        group: user.group,
      };

      return {
        user: userResponse,
        tokens,
        message: 'Login exitoso',
      };
    } catch (error) {
      request.log.error(error, 'Error en login');
      throw error;
    }
  });

  // Refrescar token
  fastify.post('/refresh', {
    schema: {
      tags: ['auth'],
      summary: 'Refrescar token de acceso',
      description: 'Genera un nuevo token de acceso usando un token de refresco',
      body: refreshTokenSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            message: { type: 'string' },
          },
        },
        401: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    const { refreshToken } = request.body as { refreshToken: string };

    try {
      // Verificar refresh token
      const decoded = await verifyRefreshToken(fastify, refreshToken);
      if (!decoded) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'Token de refresco inválido',
        };
      }

      // Verificar que el token coincida con el almacenado
              const user = await prisma.user.findUnique({
          where: { id: decoded.userId },
          select: {
            id: true,
            email: true,
            isActive: true,
            refreshToken: true,
          },
        });

      if (!user || !user.isActive || user.refreshToken !== refreshToken) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'Token de refresco inválido o usuario inactivo',
        };
      }

      // Generar nuevo access token
      const newAccessToken = await refreshAccessToken(fastify, refreshToken, {
        userId: user.id,
        email: user.email,
      });

      if (!newAccessToken) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'No se pudo generar el token de acceso',
        };
      }

      return {
        accessToken: newAccessToken,
        message: 'Token refrescado exitosamente',
      };
    } catch (error) {
      request.log.error(error, 'Error en refresh token');
      throw error;
    }
  });

  // Logout
  fastify.post('/logout', {
    preHandler: [authenticate],
    schema: {
      tags: ['auth'],
      summary: 'Cerrar sesión',
      description: 'Invalida el token de refresco del usuario',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    try {
      if (!request.user) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'Usuario no autenticado',
        };
      }

      // Eliminar refresh token de la base de datos
      await prisma.user.update({
        where: { id: request.user.userId },
        data: { refreshToken: null },
      });

      return {
        message: 'Logout exitoso',
      };
    } catch (error) {
      request.log.error(error, 'Error en logout');
      throw error;
    }
  });

  // Obtener perfil del usuario autenticado
  fastify.get('/profile', {
    preHandler: [authenticate],
    schema: {
      tags: ['auth'],
      summary: 'Obtener perfil del usuario',
      description: 'Devuelve la información del usuario autenticado',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                name: { type: ['string', 'null'] },
                role: { type: 'string' },
                isActive: { type: 'boolean' },
                lastLoginAt: { type: ['string', 'null'], format: 'date-time' },
                createdAt: { type: 'string', format: 'date-time' },
                updatedAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    try {
      if (!request.user) {
        // Status removed for compatibility
        return {
          error: 'Unauthorized',
          message: 'Usuario no autenticado',
        };
      }

      const user = await prisma.user.findUnique({
        where: { id: request.user.userId },
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          group: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!user) {
        // Status removed for compatibility
        return {
          error: 'Not Found',
          message: 'Usuario no encontrado',
        };
      }

      return { user };
    } catch (error) {
      request.log.error(error, 'Error obteniendo perfil');
      throw error;
    }
  });
};
