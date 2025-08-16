import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../config/database';
import { authenticate, requireGroup } from '../middleware/auth';
import type { Ingredient } from '../types';

// Esquemas de validación
const ingredientSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1 },
    quantity: { type: 'string', minLength: 1 },
    unit: { type: 'string', minLength: 1 },
    notes: { type: 'string' },
  },
  required: ['name', 'quantity', 'unit'],
  additionalProperties: false,
} as const;

const recipeSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    description: { type: ['string', 'null'] },
    instructions: { type: ['string', 'null'] },
    ingredients: {
      type: 'array',
      items: ingredientSchema,
    },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    group: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
      },
    },
  },
} as const;

const createRecipeSchema = {
  type: 'object',
  required: ['name', 'ingredients'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    description: { type: 'string', maxLength: 1000 },
    instructions: { type: 'string', maxLength: 5000 },
    ingredients: {
      type: 'array',
      items: ingredientSchema,
      minItems: 1,
      maxItems: 50,
    },
  },
  additionalProperties: false,
} as const;

const updateRecipeSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    description: { type: 'string', maxLength: 1000 },
    instructions: { type: 'string', maxLength: 5000 },
    ingredients: {
      type: 'array',
      items: ingredientSchema,
      minItems: 1,
      maxItems: 50,
    },
  },
  additionalProperties: false,
} as const;

export const recipeRoutes: FastifyPluginAsync = async (fastify) => {
  // Listar recetas del grupo
  fastify.get('/', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['recipes'],
      summary: 'Listar recetas del grupo',
      description: 'Obtiene todas las recetas del grupo del usuario',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1, default: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          search: { type: 'string' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: recipeSchema,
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
    if (!request.user) {
      // Status removed for compatibility
      return { error: 'Unauthorized', message: 'Usuario no autenticado' };
    }

    const { page = 1, limit = 20, search } = request.query as {
      page?: number;
      limit?: number;
      search?: string;
    };
    const skip = (page - 1) * limit;

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'Debes pertenecer a un grupo para ver recetas',
      };
    }

    const where: any = { groupId: user.groupId };
    
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const [recipes, total] = await Promise.all([
      prisma.recipe.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          group: { select: { id: true, name: true } },
        },
      }),
      prisma.recipe.count({ where }),
    ]);

    return {
      data: recipes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

  // Obtener receta por ID
  fastify.get('/:id', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['recipes'],
      summary: 'Obtener receta por ID',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
        },
        required: ['id'],
      },
      response: {
        200: recipeSchema,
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

    const { id } = request.params as { id: string };

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'Debes pertenecer a un grupo para ver recetas',
      };
    }

    const recipe = await prisma.recipe.findFirst({
      where: {
        id,
        groupId: user.groupId, // Solo recetas del mismo grupo
      },
      include: {
        group: { select: { id: true, name: true } },
      },
    });

    if (!recipe) {
      return reply.status(404).send({ error: 'Not Found', message: 'Receta no encontrada' });
    }

    return recipe;
  });

  // Crear receta
  fastify.post('/', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['recipes'],
      summary: 'Crear receta',
      description: 'Crea una nueva receta en el grupo del usuario',
      security: [{ bearerAuth: [] }],
      body: createRecipeSchema,
      response: {
        201: recipeSchema,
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

    const recipeData = request.body as {
      name: string;
      description?: string;
      instructions?: string;
      ingredients: Ingredient[];
    };

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'Debes pertenecer a un grupo para crear recetas',
      };
    }

    try {
      const recipe = await prisma.recipe.create({
        data: {
          ...recipeData,
          groupId: user.groupId,
          ingredients: recipeData.ingredients as any, // Prisma maneja JSON automáticamente
        },
        include: {
          group: { select: { id: true, name: true } },
        },
      });

      // Status removed for compatibility
      return recipe;
    } catch (error) {
      throw error;
    }
  });

  // Actualizar receta
  fastify.put('/:id', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['recipes'],
      summary: 'Actualizar receta',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
        },
        required: ['id'],
      },
      body: updateRecipeSchema,
      response: {
        200: recipeSchema,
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

    const { id } = request.params as { id: string };
    const updateData = request.body as {
      name?: string;
      description?: string;
      instructions?: string;
      ingredients?: Ingredient[];
    };

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'Debes pertenecer a un grupo para actualizar recetas',
      };
    }

    try {
      // Verificar que la receta pertenece al grupo del usuario
      const existingRecipe = await prisma.recipe.findFirst({
        where: { id, groupId: user.groupId },
      });

      if (!existingRecipe) {
        return reply.status(404).send({ error: 'Not Found', message: 'Receta no encontrada' });
      }

      const recipe = await prisma.recipe.update({
        where: { id },
        data: {
          ...updateData,
          ingredients: updateData.ingredients as any, // Prisma maneja JSON
        },
        include: {
          group: { select: { id: true, name: true } },
        },
      });

      return recipe;
    } catch (error: any) {
      if (error.code === 'P2025') {
        return reply.status(404).send({ error: 'Not Found', message: 'Receta no encontrada' });
      }
      throw error;
    }
  });

  // Eliminar receta
  fastify.delete('/:id', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['recipes'],
      summary: 'Eliminar receta',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
        },
        required: ['id'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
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

    const { id } = request.params as { id: string };

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'Debes pertenecer a un grupo para eliminar recetas',
      };
    }

    try {
      // Verificar que la receta pertenece al grupo del usuario
      const existingRecipe = await prisma.recipe.findFirst({
        where: { id, groupId: user.groupId },
        select: { name: true },
      });

      if (!existingRecipe) {
        return reply.status(404).send({ error: 'Not Found', message: 'Receta no encontrada' });
      }

      await prisma.recipe.delete({
        where: { id },
      });

      return {
        message: `Receta "${existingRecipe.name}" eliminada exitosamente`,
      };
    } catch (error: any) {
      if (error.code === 'P2025') {
        return reply.status(404).send({ error: 'Not Found', message: 'Receta no encontrada' });
      }
      throw error;
    }
  });
};
