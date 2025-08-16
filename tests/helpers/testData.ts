import { hashPassword } from '../../src/utils/auth';
import { testPrisma } from '../setup/setupTests';
import type { Ingredient } from '../../src/types';

/**
 * Datos de test reutilizables
 */
export const testUsers = {
  user1: {
    email: 'test1@example.com',
    password: 'password123',
    name: 'Test User 1',
  },
  user2: {
    email: 'test2@example.com',
    password: 'password123',
    name: 'Test User 2',
  },
  admin: {
    email: 'admin@example.com',
    password: 'admin123',
    name: 'Admin User',
  },
};

export const testGroups = {
  group1: {
    name: 'Test Family 1',
  },
  group2: {
    name: 'Test Family 2',
  },
};

export const testRecipes = {
  recipe1: {
    name: 'Test Recipe 1',
    description: 'A test recipe',
    instructions: '1. Do something\n2. Do something else',
    ingredients: [
      { name: 'Test Ingredient', quantity: '1', unit: 'cup' },
    ] as Ingredient[],
  },
  recipe2: {
    name: 'Test Recipe 2',
    description: 'Another test recipe',
    instructions: '1. Mix ingredients\n2. Cook',
    ingredients: [
      { name: 'Flour', quantity: '2', unit: 'cups' },
      { name: 'Sugar', quantity: '1', unit: 'cup' },
    ] as Ingredient[],
  },
};

/**
 * Crea un usuario de test en la base de datos
 */
export const createTestUser = async (userData: typeof testUsers.user1 = testUsers.user1) => {
  const hashedPassword = await hashPassword(userData.password);
  
  return await testPrisma.user.create({
    data: {
      email: userData.email,
      password: hashedPassword,
      name: userData.name,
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
};

/**
 * Crea un grupo de test en la base de datos
 */
export const createTestGroup = async (groupData: typeof testGroups.group1 = testGroups.group1) => {
  return await testPrisma.group.create({
    data: {
      name: groupData.name,
    },
  });
};

/**
 * Crea una receta de test en la base de datos
 */
export const createTestRecipe = async (
  groupId: string,
  recipeData: typeof testRecipes.recipe1 = testRecipes.recipe1
) => {
  return await testPrisma.recipe.create({
    data: {
      ...recipeData,
      groupId,
      ingredients: recipeData.ingredients as any,
    },
    include: {
      group: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
};

/**
 * Asigna un usuario a un grupo
 */
export const assignUserToGroup = async (userId: string, groupId: string) => {
  return await testPrisma.user.update({
    where: { id: userId },
    data: { groupId },
  });
};

/**
 * Crea un menú semanal de test
 */
export const createTestWeeklyMenu = async (groupId: string, startDate: Date = new Date()) => {
  // Ajustar al lunes de la semana
  const mondayDate = new Date(startDate);
  const dayOfWeek = mondayDate.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  mondayDate.setDate(mondayDate.getDate() + diffToMonday);

  return await testPrisma.weeklyMenu.create({
    data: {
      name: 'Test Weekly Menu',
      startDate: mondayDate,
      isActive: true,
      groupId,
      days: {
        create: [
          {
            dayOfWeek: 'MONDAY',
            date: new Date(mondayDate),
            meals: {
              create: [
                { mealType: 'BREAKFAST' },
                { mealType: 'LUNCH' },
                { mealType: 'DINNER' },
              ],
            },
          },
          {
            dayOfWeek: 'TUESDAY',
            date: new Date(mondayDate.getTime() + 24 * 60 * 60 * 1000),
            meals: {
              create: [
                { mealType: 'BREAKFAST' },
                { mealType: 'LUNCH' },
                { mealType: 'DINNER' },
              ],
            },
          },
          // ... más días si es necesario para el test
        ],
      },
    },
    include: {
      days: {
        include: {
          meals: {
            include: {
              recipe: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
        },
      },
    },
  });
};
