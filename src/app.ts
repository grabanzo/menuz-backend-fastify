import fastify, { FastifyInstance, FastifyServerOptions } from 'fastify';
import { config } from './config/environment';

// Importar plugins
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

// Importar rutas
import { authRoutes } from './routes/auth';
import { healthRoutes } from './routes/health';
import { userRoutes } from './routes/users';
import { groupRoutes } from './routes/groups';
import { recipeRoutes } from './routes/recipes';
import { weeklyMenuRoutes } from './routes/weeklyMenus';

export function build(opts: FastifyServerOptions = {}): FastifyInstance {
  const server = fastify(opts);

  // Registrar plugins de seguridad
  server.register(helmet);
  server.register(cors, {
    origin: config.CORS_ORIGIN,
    credentials: true,
  });

  // JWT
  server.register(jwt, {
    secret: config.JWT_SECRET,
  });

  // Rate limiting
  server.register(rateLimit, {
    max: config.RATE_LIMIT_MAX,
    timeWindow: config.RATE_LIMIT_TIMEWINDOW,
  });

  // Documentación con Swagger
  server.register(swagger, {
    openapi: {
      info: {
        title: 'Menuz API',
        description: 'API REST para sistema de menús digitales',
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://${config.HOST}:${config.PORT}`,
          description: 'Servidor de desarrollo',
        },
      ],
      tags: [
        { name: 'auth', description: 'Autenticación y autorización' },
        { name: 'health', description: 'Endpoints de salud del sistema' },
        { name: 'users', description: 'Gestión de usuarios' },
        { name: 'groups', description: 'Gestión de grupos familiares' },
        { name: 'recipes', description: 'Gestión de recetas' },
        { name: 'weeklyMenus', description: 'Gestión de menús semanales' },
        { name: 'meals', description: 'Gestión de comidas' },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
    },
  });

  server.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: {
      docExpansion: 'full',
      deepLinking: false,
    },
  });

  // Registrar rutas
  server.register(authRoutes, { prefix: '/api/auth' });
  server.register(healthRoutes, { prefix: '/api/health' });
  server.register(userRoutes, { prefix: '/api/users' });
  server.register(groupRoutes, { prefix: '/api/groups' });
  server.register(recipeRoutes, { prefix: '/api/recipes' });
  server.register(weeklyMenuRoutes, { prefix: '/api/weekly-menus' });

  // Hook para logging de requests
  server.addHook('preHandler', async (request, reply) => {
    request.log.info({
      method: request.method,
      url: request.url,
      userAgent: request.headers['user-agent'],
    }, 'Request recibido');
  });

  // Manejador de errores global
  server.setErrorHandler(async (error, request, reply) => {
    request.log.error(error, 'Error no manejado');
    
    if (error.validation) {
      return reply.status(400).send({
        error: 'Validation Error',
        message: 'Los datos proporcionados no son válidos',
        details: error.validation,
      });
    }

    if (error.statusCode && error.statusCode < 500) {
      return reply.status(error.statusCode).send({
        error: error.name || 'Error',
        message: error.message,
      });
    }

    return reply.status(500).send({
      error: 'Internal Server Error',
      message: 'Ha ocurrido un error interno del servidor',
    });
  });

  return server;
}
