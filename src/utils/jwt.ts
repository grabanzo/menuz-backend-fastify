import { FastifyInstance } from 'fastify';
import { JwtPayload } from './auth';

/**
 * Genera tokens de acceso y refresco para un usuario
 */
export const generateTokens = async (
  fastify: FastifyInstance,
  payload: Omit<JwtPayload, 'iat' | 'exp'>
): Promise<{ accessToken: string; refreshToken: string }> => {
  const accessToken = fastify.jwt.sign(
    payload,
    { expiresIn: '15m' } // Token de acceso válido por 15 minutos
  );

  const refreshToken = fastify.jwt.sign(
    { userId: payload.userId, email: payload.email },
    { expiresIn: '7d' } // Token de refresco válido por 7 días
  );

  return { accessToken, refreshToken };
};

/**
 * Verifica y decodifica un token
 */
export const verifyToken = async (
  fastify: FastifyInstance,
  token: string
): Promise<JwtPayload | null> => {
  try {
    const decoded = fastify.jwt.verify(token) as JwtPayload;
    return decoded;
  } catch (error) {
    return null;
  }
};

/**
 * Verifica si un token de refresco es válido
 */
export const verifyRefreshToken = async (
  fastify: FastifyInstance,
  token: string
): Promise<{ userId: string; email: string } | null> => {
  try {
    const decoded = fastify.jwt.verify(token) as { userId: string; email: string };
    return decoded;
  } catch (error) {
    return null;
  }
};

/**
 * Genera un nuevo token de acceso usando un token de refresco
 */
export const refreshAccessToken = async (
  fastify: FastifyInstance,
  refreshToken: string,
  userPayload: Omit<JwtPayload, 'iat' | 'exp'>
): Promise<string | null> => {
  const decoded = await verifyRefreshToken(fastify, refreshToken);
  if (!decoded || decoded.userId !== userPayload.userId) {
    return null;
  }

  return fastify.jwt.sign(userPayload, { expiresIn: '15m' });
};
