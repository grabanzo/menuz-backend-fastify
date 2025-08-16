import { FastifyInstance } from 'fastify';
import { build } from '../../src/app';

/**
 * Crea una instancia del servidor para testing
 */
export const createTestServer = async (): Promise<FastifyInstance> => {
  const server = build({
    logger: false, // Desactivar logs en tests
  });

  return server;
};

/**
 * Inicializa y devuelve una instancia lista para testing
 */
export const getTestServer = async (): Promise<FastifyInstance> => {
  const server = await createTestServer();
  await server.ready();
  return server;
};

/**
 * Limpia y cierra el servidor después del test
 */
export const closeTestServer = async (server: FastifyInstance): Promise<void> => {
  await server.close();
};
