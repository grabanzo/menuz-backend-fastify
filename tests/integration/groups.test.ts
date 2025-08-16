import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { createAuthenticatedUserWithGroup } from '../helpers/auth';
import { testUsers, createTestUser, createTestGroup } from '../helpers/testData';

describe('Groups Routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('POST /api/groups', () => {
    it('debería crear un grupo correctamente', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/groups',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Nuevo Grupo de Prueba',
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message');
      expect(body).toHaveProperty('group');
      expect(body.group.name).toBe('Nuevo Grupo de Prueba');
      expect(body.group.users).toHaveLength(1);
      expect(body.group._count.users).toBe(1);
    });

    it('debería fallar sin autenticación', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/groups',
        payload: {
          name: 'Grupo Sin Auth',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería fallar con nombre vacío', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/groups',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: '',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/groups/my-group', () => {
    it('debería devolver información del grupo del usuario', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'GET',
        url: '/api/groups/my-group',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.id).toBe(group.id);
      expect(body.name).toBe(group.name);
      expect(body.users).toHaveLength(1);
      expect(body._count.users).toBe(1);
    });

    it('debería fallar si el usuario no pertenece a un grupo', async () => {
      const user = await createTestUser();
      
      const loginResponse = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: testUsers.user1.email,
          password: testUsers.user1.password,
        },
      });

      const { tokens } = JSON.parse(loginResponse.body);

      const response = await server.inject({
        method: 'GET',
        url: '/api/groups/my-group',
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('PUT /api/groups/my-group', () => {
    it('debería actualizar el grupo correctamente', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'PUT',
        url: '/api/groups/my-group',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Nombre Actualizado',
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message', 'Grupo actualizado exitosamente');
      expect(body.group.name).toBe('Nombre Actualizado');
    });
  });

  describe('DELETE /api/groups/my-group', () => {
    it('debería eliminar el grupo si es el único miembro', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'DELETE',
        url: '/api/groups/my-group',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message');
      expect(body.message).toContain('eliminado exitosamente');
    });

    it('debería fallar si el grupo tiene múltiples miembros', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      // Crear segundo usuario y agregarlo al grupo
      const user2 = await createTestUser(testUsers.user2);
      const { testPrisma } = require('../setup/setupTests');
      await testPrisma.user.update({
        where: { id: user2.id },
        data: { groupId: group.id },
      });

      const response = await server.inject({
        method: 'DELETE',
        url: '/api/groups/my-group',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toContain('otros miembros');
    });
  });

  describe('GET /api/groups', () => {
    it('debería listar grupos públicos', async () => {
      // Crear varios grupos
      await createTestGroup({ name: 'Grupo Público 1' });
      await createTestGroup({ name: 'Grupo Público 2' });

      const response = await server.inject({
        method: 'GET',
        url: '/api/groups',
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('data');
      expect(body).toHaveProperty('pagination');
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('debería soportar búsqueda por nombre', async () => {
      await createTestGroup({ name: 'Familia García' });
      await createTestGroup({ name: 'Familia López' });

      const response = await server.inject({
        method: 'GET',
        url: '/api/groups?search=García',
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(1);
      expect(body.data[0].name).toBe('Familia García');
    });

    it('debería soportar paginación', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/groups?page=1&limit=1',
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.pagination.page).toBe(1);
      expect(body.pagination.limit).toBe(1);
      expect(body.data.length).toBeLessThanOrEqual(1);
    });
  });
});
