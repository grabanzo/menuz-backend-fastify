import { PrismaClient } from '@prisma/client';

// Cliente Prisma para tests
export const testPrisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL || 'file:./test.db',
    },
  },
});

// Setup que se ejecuta antes de cada test
beforeEach(async () => {
  // Limpiar todas las tablas antes de cada test
  const tablenames = await testPrisma.$queryRaw<
    Array<{ name: string }>
  >`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma_migrations';`;

  const tables = tablenames
    .map(({ name }) => name)
    .filter((name) => name !== '_prisma_migrations');

  try {
    // Disable foreign key constraints temporalmente
    await testPrisma.$executeRaw`PRAGMA foreign_keys = OFF`;
    
    // Truncar todas las tablas
    for (const table of tables) {
      await testPrisma.$executeRawUnsafe(`DELETE FROM "${table}"`);
    }
    
    // Re-enable foreign key constraints
    await testPrisma.$executeRaw`PRAGMA foreign_keys = ON`;
  } catch (error) {
    console.error('Error limpiando base de datos de test:', error);
    throw error;
  }
});

// Cleanup después de todos los tests
afterAll(async () => {
  await testPrisma.$disconnect();
});

// Configuración global de timeouts
jest.setTimeout(10000);
