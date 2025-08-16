import { FastifyRequest, FastifyReply } from 'fastify';
import { extractTokenFromHeader, JwtPayload } from '../utils/auth';
import { verifyToken } from '../utils/jwt';
import { prisma } from '../config/database';

/**
 * Middleware de autenticación
 * Verifica que el usuario esté autenticado y agrega la información del usuario al request
 */
export const authenticate = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(request.headers.authorization);
    
    if (!token) {
      reply.status(401).send({
        error: 'Unauthorized',
        message: 'Token de acceso requerido',
      });
      return;
    }

    const payload = await verifyToken(request.server, token);
    
    if (!payload) {
      reply.status(401).send({
        error: 'Unauthorized',
        message: 'Token inválido o expirado',
      });
      return;
    }

    // Verificar que el usuario existe y está activo
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, isActive: true },
    });

    if (!user || !user.isActive) {
      reply.status(401).send({
        error: 'Unauthorized',
        message: 'Usuario no encontrado o inactivo',
      });
      return;
    }

    // Agregar información del usuario al request
    request.user = payload;
  } catch (error) {
    request.log.error(error, 'Error en middleware de autenticación');
    reply.status(500).send({
      error: 'Internal Server Error',
      message: 'Error interno del servidor',
    });
  }
};

/**
 * Middleware para verificar pertenencia a grupo
 * Verifica que el usuario pertenezca a un grupo
 */
export const requireGroup = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  try {
    if (!request.user) {
      reply.status(401).send({
        error: 'Unauthorized',
        message: 'Autenticación requerida',
      });
      return;
    }

    // Verificar que el usuario pertenezca a un grupo
    const user = await prisma.user.findUnique({
      where: { id: request.user.userId },
      select: { groupId: true },
    });

    if (!user?.groupId) {
      reply.status(403).send({
        error: 'Forbidden',
        message: 'Debes pertenecer a un grupo para acceder a este recurso',
      });
      return;
    }


  } catch (error) {
    request.log.error(error, 'Error en middleware de grupo');
    reply.status(500).send({
      error: 'Internal Server Error',
      message: 'Error interno del servidor',
    });
  }
};

/**
 * Middleware de autenticación opcional
 * Agrega información del usuario si está autenticado, pero no falla si no lo está
 */
export const optionalAuthenticate = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(request.headers.authorization);
    
    if (token) {
      const payload = await verifyToken(request.server, token);
      if (payload) {
        const user = await prisma.user.findUnique({
          where: { id: payload.userId },
          select: { id: true, email: true, isActive: true },
        });

        if (user && user.isActive) {
          request.user = payload;
        }
      }
    }


  } catch (error) {
    request.log.error(error, 'Error en middleware de autenticación opcional');
    // No fallar, solo continuar sin usuario autenticado

  }
};
