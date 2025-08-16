import { prisma } from '../../../src/config/database';

describe('Database Config', () => {
  it('debería tener instancia de prisma disponible', () => {
    expect(prisma).toBeDefined();
    expect(prisma.$connect).toBeDefined();
    expect(prisma.$disconnect).toBeDefined();
  });

  it('debería poder ejecutar una query simple', async () => {
    // Test simple que ejecuta el código de conexión
    const result = await prisma.$queryRaw`SELECT 1 as test`;
    expect(result).toBeDefined();
  });
});
