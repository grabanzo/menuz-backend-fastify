import fs from 'fs';
import path from 'path';

export default async function globalTeardown(): Promise<void> {
  console.log('🧹 Limpieza global de tests iniciada');
  
  // Limpiar base de datos de test
  const testDbPath = path.join(process.cwd(), 'prisma/test.db');
  
  try {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
      console.log('✅ Base de datos de test eliminada');
    }
  } catch (error) {
    console.warn('⚠️ No se pudo eliminar la BD de test:', error);
  }
  
  console.log('✅ Limpieza global completada');
}
