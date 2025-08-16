import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../config/database';
import { authenticate, requireGroup } from '../middleware/auth';
import type { DayOfWeek, MealType } from '../types';

// Función helper para generar los días de la semana
function getWeekDays(startDate: Date): Array<{ dayOfWeek: DayOfWeek; date: Date }> {
  const days: Array<{ dayOfWeek: DayOfWeek; date: Date }> = [];
  const daysOfWeek: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
  
  const start = new Date(startDate);
  // Ajustar al lunes de la semana
  const dayOfWeek = start.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  start.setDate(start.getDate() + diffToMonday);
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    days.push({
      dayOfWeek: daysOfWeek[i]!,
      date: date,
    });
  }
  
  return days;
}

// Esquemas de validación
const mealResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    mealType: { type: 'string', enum: ['BREAKFAST', 'LUNCH', 'DINNER'] },
    notes: { type: ['string', 'null'] },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    recipe: {
      type: ['object', 'null'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        description: { type: ['string', 'null'] },
        ingredients: { type: 'array' },
      },
    },
  },
} as const;

const dayMenuResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    dayOfWeek: { type: 'string', enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] },
    date: { type: 'string', format: 'date-time' },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
    meals: {
      type: 'array',
      items: mealResponseSchema,
    },
  },
} as const;

const weeklyMenuSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    startDate: { type: 'string', format: 'date-time' },
    isActive: { type: 'boolean' },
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

const weeklyMenuWithDaysSchema = {
  type: 'object',
  properties: {
    ...weeklyMenuSchema.properties,
    days: {
      type: 'array',
      items: dayMenuResponseSchema,
    },
  },
} as const;

const createWeeklyMenuSchema = {
  type: 'object',
  required: ['name', 'startDate'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    startDate: { type: 'string', format: 'date' }, // YYYY-MM-DD
  },
  additionalProperties: false,
} as const;

const updateWeeklyMenuSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 200 },
    startDate: { type: 'string', format: 'date' },
    isActive: { type: 'boolean' },
  },
  additionalProperties: false,
} as const;

const assignMealSchema = {
  type: 'object',
  properties: {
    recipeId: { type: ['string', 'null'] },
    notes: { type: 'string', maxLength: 500 },
  },
  additionalProperties: false,
} as const;

export const weeklyMenuRoutes: FastifyPluginAsync = async (fastify) => {
  // Listar menús semanales del grupo
  fastify.get('/', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['weeklyMenus'],
      summary: 'Listar menús semanales',
      description: 'Obtiene los menús semanales del grupo del usuario',
      security: [{ bearerAuth: [] }],
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1, default: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
          isActive: { type: 'boolean' },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            data: {
              type: 'array',
              items: weeklyMenuSchema,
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

    const { page = 1, limit = 10, isActive } = request.query as {
      page?: number;
      limit?: number;
      isActive?: boolean;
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
        message: 'Debes pertenecer a un grupo para ver menús semanales',
      };
    }

    const where: any = { groupId: user.groupId };
    if (typeof isActive === 'boolean') where.isActive = isActive;

    const [weeklyMenus, total] = await Promise.all([
      prisma.weeklyMenu.findMany({
        where,
        skip,
        take: limit,
        orderBy: { startDate: 'desc' },
        include: {
          group: { select: { id: true, name: true } },
        },
      }),
      prisma.weeklyMenu.count({ where }),
    ]);

    return {
      data: weeklyMenus,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  });

  // Obtener menú semanal actual (activo)
  fastify.get('/current', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['weeklyMenus'],
      summary: 'Obtener menú semanal actual',
      description: 'Obtiene el menú semanal activo del grupo',
      security: [{ bearerAuth: [] }],
      response: {
        200: weeklyMenuWithDaysSchema,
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

    // Obtener el groupId del usuario
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      // Status removed for compatibility
      return {
        error: 'Forbidden',
        message: 'Debes pertenecer a un grupo para ver el menú semanal',
      };
    }

    const weeklyMenu = await prisma.weeklyMenu.findFirst({
      where: {
        groupId: user.groupId,
        isActive: true,
      },
      include: {
        group: { select: { id: true, name: true } },
        days: {
          orderBy: { dayOfWeek: 'asc' },
          include: {
            meals: {
              orderBy: { mealType: 'asc' },
              include: {
                recipe: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                    ingredients: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!weeklyMenu) {
      // Status removed for compatibility
      return {
        error: 'Not Found',
        message: 'No hay menú semanal activo para este grupo',
      };
    }

    return weeklyMenu;
  });

  // Obtener menú semanal por ID
  fastify.get('/:id', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['weeklyMenus'],
      summary: 'Obtener menú semanal por ID',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          id: { type: 'string' },
        },
        required: ['id'],
      },
      response: {
        200: weeklyMenuWithDaysSchema,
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
        message: 'Debes pertenecer a un grupo para ver menús semanales',
      };
    }

    const weeklyMenu = await prisma.weeklyMenu.findFirst({
      where: {
        id,
        groupId: user.groupId,
      },
      include: {
        group: { select: { id: true, name: true } },
        days: {
          orderBy: { dayOfWeek: 'asc' },
          include: {
            meals: {
              orderBy: { mealType: 'asc' },
              include: {
                recipe: {
                  select: {
                    id: true,
                    name: true,
                    description: true,
                    ingredients: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!weeklyMenu) {
      // Status removed for compatibility
      return { error: 'Not Found', message: 'Menú semanal no encontrado' };
    }

    return weeklyMenu;
  });

  // Crear menú semanal
  fastify.post('/', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['weeklyMenus'],
      summary: 'Crear menú semanal',
      description: 'Crea un nuevo menú semanal y genera automáticamente los días y comidas',
      security: [{ bearerAuth: [] }],
      body: createWeeklyMenuSchema,
      response: {
        201: weeklyMenuWithDaysSchema,
      },
    },
  }, async (request, reply) => {
    if (!request.user) {
      // Status removed for compatibility
      return { error: 'Unauthorized', message: 'Usuario no autenticado' };
    }

    const { name, startDate } = request.body as {
      name: string;
      startDate: string;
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
        message: 'Debes pertenecer a un grupo para crear menús semanales',
      };
    }

    try {
      const startDateObj = new Date(startDate);
      const weekDays = getWeekDays(startDateObj);

      // Crear el menú semanal
      const weeklyMenu = await prisma.weeklyMenu.create({
        data: {
          name,
          startDate: weekDays[0]!.date, // Lunes de la semana
          groupId: user.groupId,
          days: {
            create: weekDays.map(({ dayOfWeek, date }) => ({
              dayOfWeek,
              date,
              meals: {
                create: [
                  { mealType: 'BREAKFAST' as MealType },
                  { mealType: 'LUNCH' as MealType },
                  { mealType: 'DINNER' as MealType },
                ],
              },
            })),
          },
        },
        include: {
          group: { select: { id: true, name: true } },
          days: {
            orderBy: { dayOfWeek: 'asc' },
            include: {
              meals: {
                orderBy: { mealType: 'asc' },
                include: {
                  recipe: {
                    select: {
                      id: true,
                      name: true,
                      description: true,
                      ingredients: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      // Status removed for compatibility
      return weeklyMenu;
    } catch (error) {
      throw error;
    }
  });

  // Activar/desactivar menú semanal
  fastify.patch('/:id/toggle-active', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['weeklyMenus'],
      summary: 'Activar/desactivar menú semanal',
      description: 'Activa un menú semanal (desactiva otros) o lo desactiva',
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
            weeklyMenu: weeklyMenuSchema,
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
        message: 'Debes pertenecer a un grupo para gestionar menús semanales',
      };
    }

    try {
      // Verificar que el menú pertenece al grupo
      const existingMenu = await prisma.weeklyMenu.findFirst({
        where: { id, groupId: user.groupId },
      });

      if (!existingMenu) {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Menú semanal no encontrado' };
      }

      if (existingMenu.isActive) {
        // Desactivar este menú
        const weeklyMenu = await prisma.weeklyMenu.update({
          where: { id },
          data: { isActive: false },
          include: {
            group: { select: { id: true, name: true } },
          },
        });

        return {
          message: `Menú "${weeklyMenu.name}" desactivado`,
          weeklyMenu,
        };
      } else {
        // Desactivar todos los menús del grupo y activar este
        await prisma.weeklyMenu.updateMany({
          where: { groupId: user.groupId },
          data: { isActive: false },
        });

        const weeklyMenu = await prisma.weeklyMenu.update({
          where: { id },
          data: { isActive: true },
          include: {
            group: { select: { id: true, name: true } },
          },
        });

        return {
          message: `Menú "${weeklyMenu.name}" activado`,
          weeklyMenu,
        };
      }
    } catch (error: any) {
      if (error.code === 'P2025') {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Menú semanal no encontrado' };
      }
      throw error;
    }
  });

  // Asignar receta a una comida específica
  fastify.put('/:weeklyMenuId/days/:dayId/meals/:mealId', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['weeklyMenus'],
      summary: 'Asignar receta a comida',
      description: 'Asigna o desasigna una receta a una comida específica del menú',
      security: [{ bearerAuth: [] }],
      params: {
        type: 'object',
        properties: {
          weeklyMenuId: { type: 'string' },
          dayId: { type: 'string' },
          mealId: { type: 'string' },
        },
        required: ['weeklyMenuId', 'dayId', 'mealId'],
      },
      body: assignMealSchema,
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            meal: mealResponseSchema,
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

    const { weeklyMenuId, dayId, mealId } = request.params as {
      weeklyMenuId: string;
      dayId: string;
      mealId: string;
    };

    const { recipeId, notes } = request.body as {
      recipeId?: string | null;
      notes?: string;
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
        message: 'Debes pertenecer a un grupo para gestionar comidas',
      };
    }

    try {
      // Verificar que la comida pertenece al grupo del usuario
      const meal = await prisma.meal.findFirst({
        where: {
          id: mealId,
          dayMenu: {
            id: dayId,
            weeklyMenu: {
              id: weeklyMenuId,
              groupId: user.groupId,
            },
          },
        },
      });

      if (!meal) {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Comida no encontrada' };
      }

      // Si se proporciona recipeId, verificar que pertenece al grupo
      if (recipeId) {
        const recipe = await prisma.recipe.findFirst({
          where: { id: recipeId, groupId: user.groupId },
        });

        if (!recipe) {
          // Status removed for compatibility
          return { error: 'Not Found', message: 'Receta no encontrada' };
        }
      }

      // Actualizar la comida
      const updatedMeal = await prisma.meal.update({
        where: { id: mealId },
        data: {
          recipeId: recipeId || null,
          notes: notes || null,
        },
        include: {
          recipe: recipeId ? {
            select: {
              id: true,
              name: true,
              description: true,
              ingredients: true,
            },
          } : false,
        },
      });

      const message = recipeId 
        ? `Receta asignada exitosamente a ${meal.mealType.toLowerCase()}`
        : `Receta desasignada de ${meal.mealType.toLowerCase()}`;

      return {
        message,
        meal: updatedMeal,
      };
    } catch (error: any) {
      if (error.code === 'P2025') {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Comida no encontrada' };
      }
      throw error;
    }
  });

  // Eliminar menú semanal
  fastify.delete('/:id', {
    preHandler: [authenticate, requireGroup],
    schema: {
      tags: ['weeklyMenus'],
      summary: 'Eliminar menú semanal',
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
        message: 'Debes pertenecer a un grupo para eliminar menús semanales',
      };
    }

    try {
      // Verificar que el menú pertenece al grupo del usuario
      const existingMenu = await prisma.weeklyMenu.findFirst({
        where: { id, groupId: user.groupId },
        select: { name: true },
      });

      if (!existingMenu) {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Menú semanal no encontrado' };
      }

      // Eliminar el menú (cascade eliminará días y comidas)
      await prisma.weeklyMenu.delete({
        where: { id },
      });

      return {
        message: `Menú semanal "${existingMenu.name}" eliminado exitosamente`,
      };
    } catch (error: any) {
      if (error.code === 'P2025') {
        // Status removed for compatibility
        return { error: 'Not Found', message: 'Menú semanal no encontrado' };
      }
      throw error;
    }
  });
};
