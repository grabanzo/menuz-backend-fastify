import { PrismaClient } from '@prisma/client';

export default async function globalSetup(): Promise<void> {
  console.log('🧪 Configuración global de tests iniciada');
  
  // Configurar variables de entorno para testing
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = 'file:./test.db';
  process.env.JWT_SECRET = 'test-jwt-secret-very-secure';
  process.env.PORT = '0'; // Puerto aleatorio para evitar conflictos
  
  // Crear base de datos de test
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });

  try {
    // Ejecutar migraciones en la BD de test
    const { execSync } = require('child_process');
    execSync('npx prisma migrate deploy', {
      env: { ...process.env, DATABASE_URL: process.env.DATABASE_URL },
      stdio: 'inherit',
    });
    
    console.log('✅ Base de datos de test configurada');
  } catch (error) {
    console.error('❌ Error configurando BD de test:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}
