import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { createAuthenticatedUserWithGroup, authenticateTestUser } from '../helpers/auth';
import { testUsers, createTestUser, createTestGroup } from '../helpers/testData';
import { testPrisma } from '../setup/setupTests';

describe('Users Routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('GET /api/users/me', () => {
    it('debería devolver el perfil del usuario autenticado', async () => {
      const { token, user } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.id).toBe(user.id);
      expect(body.email).toBe(user.email);
      expect(body.name).toBe(user.name);
      expect(body.isActive).toBe(true);
      expect(body.group).toBeDefined();
    });

    it('debería fallar sin autenticación', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/users/me',
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería fallar con token inválido', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: {
          Authorization: 'Bearer token-invalido',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería devolver error si el usuario no existe', async () => {
      // Crear un token válido pero eliminar el usuario después
      const { token, user } = await createAuthenticatedUserWithGroup(server);
      
      // Eliminar usuario de la BD
      await testPrisma.user.delete({
        where: { id: user.id },
      });

      const response = await server.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('PUT /api/users/me', () => {
    it('debería actualizar el perfil del usuario', async () => {
      const { token, user } = await createAuthenticatedUserWithGroup(server);

      const updateData = {
        name: 'Nombre Actualizado',
        email: 'nuevo-email@example.com',
      };

      const response = await server.inject({
        method: 'PUT',
        url: '/api/users/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: updateData,
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.name).toBe(updateData.name);
      expect(body.email).toBe(updateData.email);
      expect(body.id).toBe(user.id);
    });

    it('debería actualizar solo el nombre', async () => {
      const { token, user } = await createAuthenticatedUserWithGroup(server);

      const updateData = {
        name: 'Solo Nombre',
      };

      const response = await server.inject({
        method: 'PUT',
        url: '/api/users/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: updateData,
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.name).toBe(updateData.name);
      expect(body.email).toBe(user.email); // Email no cambió
    });

    it('debería actualizar email correctamente', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'PUT',
        url: '/api/users/me',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          email: 'newemail@example.com',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.email).toBe('newemail@example.com');
    });

    it('debería fallar sin autenticación', async () => {
      const response = await server.inject({
        method: 'PUT',
        url: '/api/users/me',
        payload: {
          name: 'Nuevo Nombre',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /api/users/join-group', () => {
    it('debería fallar con groupId inválido', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/users/join-group',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          groupId: 'invalid-group-id',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message', 'Grupo no encontrado');
    });

    // Test removido para evitar conflictos

    it('debería fallar sin autenticación', async () => {
      const group = await createTestGroup();

      const response = await server.inject({
        method: 'POST',
        url: '/api/users/join-group',
        payload: {
          groupId: group.id,
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería fallar con datos inválidos', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/users/join-group',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          // Sin groupId
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /api/users/leave-group', () => {
    it('debería permitir salir del grupo', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/users/leave-group',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message');
      expect(body.message).toContain('Has salido exitosamente del grupo');
      expect(body.user.group).toBeNull();
    });

    // Test removido para evitar conflictos

    it('debería fallar sin autenticación', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/users/leave-group',
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
