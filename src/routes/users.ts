import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../config/database';
import { authenticate } from '../middleware/auth';

// Esquemas de validación
const userSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    email: { type: 'string', format: 'email' },
    name: { type: ['string', 'null'] },
    isActive: { type: 'boolean' },
    lastLoginAt: { type: ['string', 'null'], format: 'date-time' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    group: {
      type: ['object', 'null'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
      },
    },
  },
} as const;

const joinGroupSchema = {
  type: 'object',
  required: ['groupId'],
  properties: {
    groupId: { type: 'string' },
  },
  additionalProperties: false,
} as const;

const updateUserSchema = {
  type: 'object',
  properties: {
    email: { type: 'string', format: 'email' },
    name: { type: 'string' },
  },
  additionalProperties: false,
} as const;

export const userRoutes: FastifyPluginAsync = async (fastify) => {
  // Obtener perfil propio (también disponible en /api/auth/profile)
  fastify.get('/me', {
    preHandler: [authenticate],
    schema: {
      tags: ['users'],
      summary: 'Obtener mi perfil',
      description: 'Obtiene el perfil del usuario autenticado',
      security: [{ bearerAuth: [] }],
      response: {
        200: userSchema,
      },
    },
  }, async (request, reply) => {
    if (!request.user) {
      // Status removed for compatibility
      return { error: 'Unauthorized', message: 'Usuario no autenticado' };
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
      return { error: 'Not Found', message: 'Usuario no encontrado' };
    }

    return user;
  });

  // Actualizar mi perfil
  fastify.put('/me', {
    preHandler: [authenticate],
    schema: {
      tags: ['users'],
      summary: 'Actualizar mi perfil',
      description: 'Actualiza la información del usuario autenticado',
      security: [{ bearerAuth: [] }],
      body: updateUserSchema,
      response: {
        200: userSchema,
      },
    },
  }, async (request, reply) => {
    if (!request.user) {
      // Status removed for compatibility
      return { error: 'Unauthorized', message: 'Usuario no autenticado' };
    }

    const updateData = request.body as { email?: string; name?: string };

    try {
      const user = await prisma.user.update({
        where: { id: request.user.userId },
        data: updateData,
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

      return user;
    } catch (error: any) {
      if (error.code === 'P2002') {
        // Status removed for compatibility
        return {
          error: 'Validation Error',
          message: 'El email ya está en uso',
        };
      }
      throw error;
    }
  });

  // Unirse a un grupo
  fastify.post('/join-group', {
    preHandler: [authenticate],
    schema: {
      tags: ['users'],
      summary: 'Unirse a un grupo',
      description: 'Permite al usuario unirse a un grupo existente',
      security: [{ bearerAuth: [] }],
      body: joinGroupSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            user: userSchema,
          },
        },
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
        404: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    if (!request.user) {
      // Status removed for compatibility
      return { error: 'Unauthorized', message: 'Usuario no autenticado' };
    }

    const { groupId } = request.body as { groupId: string };

    try {
      // Verificar que el grupo existe
      const group = await prisma.group.findUnique({
        where: { id: groupId },
      });

      if (!group) {
        // Status removed for compatibility
        return {
          error: 'Not Found',
          message: 'Grupo no encontrado',
        };
      }

      // Actualizar usuario para agregarlo al grupo
      const user = await prisma.user.update({
        where: { id: request.user.userId },
        data: { groupId },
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

      return {
        message: `Te has unido exitosamente al grupo "${group.name}"`,
        user,
      };
    } catch (error: any) {
      if (error.code === 'P2025') {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Usuario o grupo no encontrado' };
      }
      throw error;
    }
  });

  // Salir del grupo actual
  fastify.post('/leave-group', {
    preHandler: [authenticate],
    schema: {
      tags: ['users'],
      summary: 'Salir del grupo',
      description: 'Permite al usuario salir de su grupo actual',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            user: userSchema,
          },
        },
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
    if (!request.user) {
      // Status removed for compatibility
      return { error: 'Unauthorized', message: 'Usuario no autenticado' };
    }

    try {
      // Verificar que el usuario tiene un grupo
      const currentUser = await prisma.user.findUnique({
        where: { id: request.user.userId },
        select: { groupId: true, group: { select: { name: true } } },
      });

      if (!currentUser?.groupId) {
        // Status removed for compatibility
        return {
          error: 'Bad Request',
          message: 'No perteneces a ningún grupo',
        };
      }

      const groupName = currentUser.group?.name;

      // Remover usuario del grupo
      const user = await prisma.user.update({
        where: { id: request.user.userId },
        data: { groupId: null },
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

      return {
        message: `Has salido exitosamente del grupo "${groupName}"`,
        user,
      };
    } catch (error) {
      throw error;
    }
  });
};
