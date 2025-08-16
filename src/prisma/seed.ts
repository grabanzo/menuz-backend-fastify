import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../utils/auth';
import type { Ingredient } from '../types';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seeding de la base de datos...');

  try {
    // Crear usuarios de ejemplo con contraseñas
    const user1Password = await hashPassword('user123');   // Contraseña por defecto
    const user2Password = await hashPassword('user321'); // Contraseña por defecto

    const user1 = await prisma.user.upsert({
      where: { email: 'marcos@grabanzo.org' },
      update: {},
      create: {
        email: 'marcos@grabanzo.org',
        password: user1Password,
        name: 'Marcos',
        isActive: true,
      },
    });

    const user2 = await prisma.user.upsert({
      where: { email: 'cris@grabanzo.org' },
      update: {},
      create: {
        email: 'cris@grabanzo.org',
        password: user2Password,
        name: 'Cris',
        isActive: true,
      },
    });

    console.log('✅ Usuarios creados:', { 
      user1: user1.email, 
      user2: user2.email,
    });

    // Crear grupos de ejemplo
    const group1 = await prisma.group.upsert({
      where: { id: 'group-1' },
      update: {},
      create: {
        id: 'group-1',
        name: 'Familia',
      },
    });

    console.log('✅ Grupos creados:', { 
      group1: group1.name, 
    });

    // Asignar usuarios a grupos
    await prisma.user.update({
      where: { id: user1.id },
      data: { groupId: group1.id },
    });

    await prisma.user.update({
      where: { id: user2.id },
      data: { groupId: group1.id },
    });

    console.log('✅ Usuarios asignados a grupos');

    // Crear recetas de ejemplo
    const recipes: Array<{
      id: string;
      name: string;
      description: string;
      instructions: string;
      ingredients: Ingredient[];
      groupId: string;
    }> = [
      {
        id: 'recipe-1',
        name: 'Tortilla Española',
        description: 'Clásica tortilla de patatas española',
        instructions: '1. Pelar y cortar las patatas en láminas finas\n2. Freír las patatas en aceite abundante\n3. Batir los huevos y mezclar con las patatas\n4. Cuajar la tortilla por ambos lados',
        ingredients: [
          { name: 'Patatas', quantity: '4', unit: 'unidades' },
          { name: 'Huevos', quantity: '6', unit: 'unidades' },
          { name: 'Aceite de oliva', quantity: '200', unit: 'ml' },
          { name: 'Sal', quantity: '1', unit: 'pizca' },
        ],
        groupId: group1.id,
      },
      {
        id: 'recipe-2',
        name: 'Ensalada César',
        description: 'Ensalada fresca con pollo y aderezo César',
        instructions: '1. Lavar y cortar la lechuga\n2. Cocinar el pollo a la plancha\n3. Preparar el aderezo César\n4. Mezclar todos los ingredientes',
        ingredients: [
          { name: 'Lechuga romana', quantity: '1', unit: 'cabeza' },
          { name: 'Pechuga de pollo', quantity: '2', unit: 'filetes' },
          { name: 'Pan tostado', quantity: '2', unit: 'rebanadas' },
          { name: 'Queso parmesano', quantity: '50', unit: 'gramos' },
          { name: 'Aderezo César', quantity: '3', unit: 'cucharadas' },
        ],
        groupId: group1.id,
      },
      // Recetas del Grupo 2 (Familia López)
      {
        id: 'recipe-3',
        name: 'Pasta Carbonara',
        description: 'Pasta italiana con huevo, panceta y queso',
        instructions: '1. Cocer la pasta al dente\n2. Freír la panceta hasta que esté dorada\n3. Batir huevos con queso parmesano\n4. Mezclar todo sin que se cuajen los huevos',
        ingredients: [
          { name: 'Pasta', quantity: '400', unit: 'gramos' },
          { name: 'Panceta', quantity: '150', unit: 'gramos' },
          { name: 'Huevos', quantity: '3', unit: 'unidades' },
          { name: 'Queso parmesano', quantity: '100', unit: 'gramos' },
          { name: 'Pimienta negra', quantity: '1', unit: 'pizca' },
        ],
        groupId: group1.id,
      },
      {
        id: 'recipe-4',
        name: 'Tostadas con Aguacate',
        description: 'Desayuno saludable con aguacate y huevo',
        instructions: '1. Tostar el pan\n2. Machacar el aguacate con limón y sal\n3. Hervir el huevo al gusto\n4. Montar las tostadas',
        ingredients: [
          { name: 'Pan integral', quantity: '2', unit: 'rebanadas' },
          { name: 'Aguacate', quantity: '1', unit: 'unidad' },
          { name: 'Huevo', quantity: '1', unit: 'unidad' },
          { name: 'Limón', quantity: '1/2', unit: 'unidad' },
          { name: 'Sal', quantity: '1', unit: 'pizca' },
        ],
        groupId: group1.id,
      },
      {
        id: 'recipe-5',
        name: 'Pollo al Horno',
        description: 'Pollo asado con verduras y hierbas',
        instructions: '1. Precalentar el horno a 180°C\n2. Sazonar el pollo con hierbas y aceite\n3. Cortar las verduras\n4. Hornear durante 45 minutos',
        ingredients: [
          { name: 'Pollo entero', quantity: '1', unit: 'unidad' },
          { name: 'Patatas', quantity: '3', unit: 'unidades' },
          { name: 'Zanahorias', quantity: '2', unit: 'unidades' },
          { name: 'Cebolla', quantity: '1', unit: 'unidad' },
          { name: 'Romero', quantity: '2', unit: 'ramas' },
          { name: 'Aceite de oliva', quantity: '3', unit: 'cucharadas' },
        ],
        groupId: group1.id,
      },
    ];

    for (const recipe of recipes) {
      await prisma.recipe.upsert({
        where: { id: recipe.id },
        update: {},
        create: {
          id: recipe.id,
          name: recipe.name,
          description: recipe.description,
          instructions: recipe.instructions,
          ingredients: recipe.ingredients as any, // Prisma maneja JSON automáticamente
          groupId: recipe.groupId,
        },
      });
    }

    console.log('✅ Recetas creadas:', recipes.length, 'recetas');

    // Crear menú semanal de ejemplo para el Grupo 2 (Familia López)
    const startDate = new Date();
    // Ajustar al lunes de esta semana
    const dayOfWeek = startDate.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    startDate.setDate(startDate.getDate() + diffToMonday);

    const weeklyMenu = await prisma.weeklyMenu.create({
      data: {
        name: 'Menú Semanal',
        startDate: startDate,
        isActive: true,
        groupId: group1.id,
        days: {
          create: [
            {
              dayOfWeek: 'MONDAY',
              date: new Date(startDate.getTime()),
              meals: {
                create: [
                  { 
                    mealType: 'BREAKFAST',
                    recipeId: 'recipe-4', // Tostadas con Aguacate
                  },
                  { 
                    mealType: 'LUNCH',
                    recipeId: 'recipe-3', // Pasta Carbonara
                  },
                  { 
                    mealType: 'DINNER',
                    recipeId: 'recipe-5', // Pollo al Horno
                    notes: 'Servir con ensalada verde'
                  },
                ],
              },
            },
            {
              dayOfWeek: 'TUESDAY',
              date: new Date(startDate.getTime() + 24 * 60 * 60 * 1000),
              meals: {
                create: [
                  { mealType: 'BREAKFAST' },
                  { mealType: 'LUNCH' },
                  { mealType: 'DINNER' },
                ],
              },
            },
            {
              dayOfWeek: 'WEDNESDAY',
              date: new Date(startDate.getTime() + 2 * 24 * 60 * 60 * 1000),
              meals: {
                create: [
                  { mealType: 'BREAKFAST' },
                  { mealType: 'LUNCH' },
                  { mealType: 'DINNER' },
                ],
              },
            },
            {
              dayOfWeek: 'THURSDAY',
              date: new Date(startDate.getTime() + 3 * 24 * 60 * 60 * 1000),
              meals: {
                create: [
                  { mealType: 'BREAKFAST' },
                  { mealType: 'LUNCH' },
                  { mealType: 'DINNER' },
                ],
              },
            },
            {
              dayOfWeek: 'FRIDAY',
              date: new Date(startDate.getTime() + 4 * 24 * 60 * 60 * 1000),
              meals: {
                create: [
                  { mealType: 'BREAKFAST' },
                  { mealType: 'LUNCH' },
                  { mealType: 'DINNER' },
                ],
              },
            },
            {
              dayOfWeek: 'SATURDAY',
              date: new Date(startDate.getTime() + 5 * 24 * 60 * 60 * 1000),
              meals: {
                create: [
                  { mealType: 'BREAKFAST' },
                  { mealType: 'LUNCH' },
                  { mealType: 'DINNER' },
                ],
              },
            },
            {
              dayOfWeek: 'SUNDAY',
              date: new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000),
              meals: {
                create: [
                  { mealType: 'BREAKFAST' },
                  { mealType: 'LUNCH' },
                  { mealType: 'DINNER' },
                ],
              },
            },
          ],
        },
      },
    });

    console.log('✅ Menú semanal creado para la Familia López');

    console.log('🎉 Seeding completado exitosamente!');
  } catch (error) {
    console.error('❌ Error durante el seeding:', error);
    throw error;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
