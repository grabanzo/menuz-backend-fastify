import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../config/database';

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  // Health check básico
  fastify.get('/', {
    schema: {
      tags: ['health'],
      summary: 'Health check básico',
      description: 'Verifica que el servidor esté funcionando',
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            timestamp: { type: 'string' },
            uptime: { type: 'number' },
          },
        },
      },
    },
  }, async (request, reply) => {
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  });

  // Health check con base de datos
  fastify.get('/db', {
    schema: {
      tags: ['health'],
      summary: 'Health check con base de datos',
      description: 'Verifica la conexión con la base de datos',
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            database: { type: 'string' },
            timestamp: { type: 'string' },
          },
        },
        503: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            database: { type: 'string' },
            error: { type: 'string' },
            timestamp: { type: 'string' },
          },
        },
      },
    },
  }, async (request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      
      return {
        status: 'OK',
        database: 'Connected',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      reply.status(503);
      return {
        status: 'ERROR',
        database: 'Disconnected',
        error: error instanceof Error ? error.message : 'Error desconocido',
        timestamp: new Date().toISOString(),
      };
    }
  });
};
