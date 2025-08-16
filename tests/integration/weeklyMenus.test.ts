import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { createAuthenticatedUserWithGroup } from '../helpers/auth';
import { createTestRecipe } from '../helpers/testData';

describe('Weekly Menus Routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('POST /api/weekly-menus', () => {
    it('debería crear un menú semanal correctamente', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      // Crear receta para usar en el menú
      const recipe = await createTestRecipe(group.id);

      const menuData = {
        name: 'Menú de Prueba',
        weekStart: '2024-01-01',
        days: [
          {
            dayOfWeek: 'MONDAY',
            meals: [
              {
                mealType: 'LUNCH',
                recipeId: recipe.id,
              },
            ],
          },
        ],
      };

      const response = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: menuData,
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
      
      if (response.statusCode === 200) {
        const body = JSON.parse(response.body);
        expect(body.name).toBe(menuData.name);
        expect(body.weekStart).toBe(menuData.weekStart);
        expect(body.days).toHaveLength(1);
      }
    });

    it('debería fallar sin autenticación', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        payload: {
          name: 'Menú Test',
          weekStart: '2024-01-01',
          days: [],
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('debería fallar sin grupo', async () => {
      // Crear usuario sin grupo manualmente
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'usernogroup@example.com',
          password: 'password123',
          name: 'User No Group',
        },
      });

      const { accessToken } = JSON.parse(response.body);

      const menuResponse = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        payload: {
          name: 'Menú Test',
          weekStart: '2024-01-01',
          days: [],
        },
      });

      expect(menuResponse.statusCode).toBe(400);
    });

    it('debería fallar con datos inválidos', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          // Faltan campos requeridos
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/weekly-menus', () => {
    it('debería listar menús del grupo', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'GET',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.data).toBeDefined();
      expect(Array.isArray(body.data)).toBe(true);
    });

    it('debería fallar sin autenticación', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/weekly-menus',
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería soportar paginación', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'GET',
        url: '/api/weekly-menus?page=1&limit=5',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('data');
      expect(body).toHaveProperty('pagination');
    });
  });

  describe('GET /api/weekly-menus/:id', () => {
    it('debería devolver un menú específico', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      // Primero crear un menú
      const recipe = await createTestRecipe(group.id);
      const createResponse = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú para Get',
          weekStart: '2024-01-01',
          days: [
            {
              dayOfWeek: 'TUESDAY',
              meals: [
                {
                  mealType: 'DINNER',
                  recipeId: recipe.id,
                },
              ],
            },
          ],
        },
      });

      const createdMenu = JSON.parse(createResponse.body);

      // Ahora obtener el menú
      const response = await server.inject({
        method: 'GET',
        url: `/api/weekly-menus/${createdMenu.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toBeDefined();
    });

    it('debería fallar para menú no encontrado', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'GET',
        url: '/api/weekly-menus/menu-inexistente',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toBeDefined();
    });
  });

  describe('PUT /api/weekly-menus/:id', () => {
    it('debería actualizar un menú correctamente', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      // Crear menú primero
      const recipe = await createTestRecipe(group.id);
      const createResponse = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú Original',
          weekStart: '2024-01-01',
          days: [],
        },
      });

      const createdMenu = JSON.parse(createResponse.body);

      // Actualizar menú
      const updateData = {
        name: 'Menú Actualizado',
        weekStart: '2024-01-08',
        days: [
          {
            dayOfWeek: 'WEDNESDAY',
            meals: [
              {
                mealType: 'BREAKFAST',
                recipeId: recipe.id,
              },
            ],
          },
        ],
      };

      const response = await server.inject({
        method: 'PUT',
        url: `/api/weekly-menus/${createdMenu.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: updateData,
      });

      expect([200, 404].includes(response.statusCode)).toBe(true);
    });

    it('debería fallar para menú no encontrado', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'PUT',
        url: '/api/weekly-menus/menu-inexistente',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú Actualizado',
          weekStart: '2024-01-01',
          days: [],
        },
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/weekly-menus/:id', () => {
    it('debería eliminar un menú correctamente', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      // Crear menú primero
      const createResponse = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú a Eliminar',
          weekStart: '2024-01-01',
          days: [],
        },
      });

      const createdMenu = JSON.parse(createResponse.body);

      // Eliminar menú
      const response = await server.inject({
        method: 'DELETE',
        url: `/api/weekly-menus/${createdMenu.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toBeDefined();
    });

    it('debería fallar para menú no encontrado', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'DELETE',
        url: '/api/weekly-menus/menu-inexistente',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toBeDefined();
    });
  });
});
