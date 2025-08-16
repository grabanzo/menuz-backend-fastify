import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../config/database';
import { authenticate, requireGroup } from '../middleware/auth';

// Esquemas de validación
const groupSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    _count: {
      type: 'object',
      properties: {
        users: { type: 'number' },
        recipes: { type: 'number' },
        weeklyMenus: { type: 'number' },
      },
    },
  },
} as const;

const groupWithMembersSchema = {
  type: 'object',
  properties: {
    ...groupSchema.properties,
    users: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: ['string', 'null'] },
          email: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
} as const;

const createGroupSchema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
  },
  additionalProperties: false,
} as const;

const updateGroupSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100 },
  },
  additionalProperties: false,
} as const;

export const groupRoutes: FastifyPluginAsync = async (fastify) => {
  // Crear un nuevo grupo
  fastify.post('/', {
    preHandler: [authenticate],
    schema: {
      tags: ['groups'],
      summary: 'Crear grupo',
      description: 'Crea un nuevo grupo y asigna al usuario como miembro',
      security: [{ bearerAuth: [] }],
      body: createGroupSchema,
      response: {
        201: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            group: groupWithMembersSchema,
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

    const { name } = request.body as { name: string };

    try {
      // Crear el grupo
      const group = await prisma.group.create({
        data: { name },
        select: {
          id: true,
          name: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // Asignar el usuario al grupo
      await prisma.user.update({
        where: { id: request.user.userId },
        data: { groupId: group.id },
      });

      // Obtener el grupo con los miembros
      const groupWithMembers = await prisma.group.findUnique({
        where: { id: group.id },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              users: true,
              recipes: true,
              weeklyMenus: true,
            },
          },
        },
      });

      // Status removed for compatibility
      return {
        message: `Grupo "${name}" creado exitosamente`,
        group: groupWithMembers,
      };
    } catch (error) {
      throw error;
    }
  });

  // Obtener información del grupo actual del usuario
  fastify.get('/my-group', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['groups'],
      summary: 'Obtener mi grupo',
      description: 'Obtiene la información del grupo al que pertenece el usuario',
      security: [{ bearerAuth: [] }],
      response: {
        200: groupWithMembersSchema,
        403: {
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

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'No perteneces a ningún grupo',
      };
    }

    const group = await prisma.group.findUnique({
      where: { id: user.groupId },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: {
          select: {
            users: true,
            recipes: true,
            weeklyMenus: true,
          },
        },
      },
    });

    if (!group) {
      // Status removed for compatibility
      return { error: 'Not Found', message: 'Grupo no encontrado' };
    }

    return group;
  });

  // Actualizar información del grupo (solo miembros del grupo)
  fastify.put('/my-group', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['groups'],
      summary: 'Actualizar mi grupo',
      description: 'Actualiza la información del grupo al que pertenece el usuario',
      security: [{ bearerAuth: [] }],
      body: updateGroupSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            group: groupWithMembersSchema,
          },
        },
        403: {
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

    const updateData = request.body as { name?: string };

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'No perteneces a ningún grupo',
      };
    }

    try {
      await prisma.group.update({
        where: { id: user.groupId },
        data: updateData,
      });

      // Obtener el grupo actualizado
      const group = await prisma.group.findUnique({
        where: { id: user.groupId },
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
              createdAt: true,
            },
            orderBy: { createdAt: 'asc' },
          },
          _count: {
            select: {
              users: true,
              recipes: true,
              weeklyMenus: true,
            },
          },
        },
      });

      return {
        message: 'Grupo actualizado exitosamente',
        group,
      };
    } catch (error: any) {
      if (error.code === 'P2025') {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Grupo no encontrado' };
      }
      throw error;
    }
  });

  // Eliminar grupo (solo si eres el único miembro)
  fastify.delete('/my-group', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['groups'],
      summary: 'Eliminar mi grupo',
      description: 'Elimina el grupo si eres el único miembro',
      security: [{ bearerAuth: [] }],
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
        400: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
        403: {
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

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'No perteneces a ningún grupo',
      };
    }

    // Verificar cuántos miembros tiene el grupo
    const group = await prisma.group.findUnique({
      where: { id: user.groupId },
      include: {
        _count: { select: { users: true } },
      },
    });

    if (!group) {
      // Status removed for compatibility
      return { error: 'Not Found', message: 'Grupo no encontrado' };
    }

    if (group._count.users > 1) {
      // Status removed for compatibility
      return {
        error: 'Bad Request',
        message: 'No puedes eliminar un grupo que tiene otros miembros. Primero deben salir del grupo.',
      };
    }

    try {
      // Eliminar el grupo (cascade eliminará relaciones)
      await prisma.group.delete({
        where: { id: user.groupId },
      });

      return {
        message: `Grupo "${group.name}" eliminado exitosamente`,
      };
    } catch (error) {
      throw error;
    }
  });

  // Obtener grupos públicos disponibles (para unirse)
  fastify.get('/', {
    schema: {
      tags: ['groups'],
      summary: 'Listar grupos disponibles',
      description: 'Lista grupos públicos a los que se puede unir (funcionalidad básica)',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1, default: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
          search: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: groupSchema,
            },
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'number' },
                limit: { type: 'number' },
                total: { type: 'number' },
                totalPages: { type: 'number' },
              },
            },
          },
        },
      },
    },
  }, async (request, reply) => {
    const { page = 1, limit = 10, search } = request.query as {
      page?: number;
      limit?: number;
      search?: string;
    };
    const skip = (page - 1) * limit;

    const where = search
      ? {
          name: {
            contains: search,
          },
        }
      : {};

    const [groups, total] = await Promise.all([
      prisma.group.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              users: true,
              recipes: true,
              weeklyMenus: true,
            },
          },
        },
      }),
      prisma.group.count({ where }),
    ]);

    return {
      data: groups,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });
};
