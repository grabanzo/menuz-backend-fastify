import { FastifyInstance } from 'fastify';
import { generateTokens } from '../../src/utils/jwt';
import { createTestUser, testUsers } from './testData';

/**
 * Autentica un usuario y devuelve su token
 */
export const authenticateTestUser = async (
  server: FastifyInstance,
  userData: typeof testUsers.user1 = testUsers.user1
): Promise<{ user: any; token: string; refreshToken: string }> => {
  const user = await createTestUser(userData);
  
  const tokens = await generateTokens(server, {
    userId: user.id,
    email: user.email,
  });

  return {
    user,
    token: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};

/**
 * Headers de autenticación para usar en requests
 */
export const authHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

/**
 * Crea un usuario autenticado con grupo asignado
 */
export const createAuthenticatedUserWithGroup = async (
  server: FastifyInstance,
  userData: typeof testUsers.user1 = testUsers.user1,
  groupName: string = 'Test Group'
) => {
  const { testPrisma } = require('../setup/setupTests');
  
  // Crear grupo
  const group = await testPrisma.group.create({
    data: { name: groupName },
  });

  // Crear usuario
  const user = await createTestUser(userData);

  // Asignar usuario al grupo
  await testPrisma.user.update({
    where: { id: user.id },
    data: { groupId: group.id },
  });

  // Generar tokens
  const tokens = await generateTokens(server, {
    userId: user.id,
    email: user.email,
  });

  return {
    user: { ...user, group },
    group,
    token: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };
};
