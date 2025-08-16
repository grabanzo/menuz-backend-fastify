import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { createAuthenticatedUserWithGroup } from '../helpers/auth';
import { testRecipes, createTestRecipe, createTestUser } from '../helpers/testData';

describe('Recipes Routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('POST /api/recipes', () => {
    it('debería crear una receta correctamente', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: testRecipes.recipe1,
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.name).toBe(testRecipes.recipe1.name);
      expect(body.description).toBe(testRecipes.recipe1.description);
      expect(body.instructions).toBe(testRecipes.recipe1.instructions);
      expect(body.ingredients).toEqual(testRecipes.recipe1.ingredients);
      expect(body.group.id).toBe(group.id);
    });

    it('debería fallar sin autenticación', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        payload: testRecipes.recipe1,
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería fallar sin grupo', async () => {
      const { testPrisma } = require('../setup/setupTests');
      const user = await createTestUser();
      
      const loginResponse = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: 'test1@example.com',
          password: 'password123',
        },
      });

      const { tokens } = JSON.parse(loginResponse.body);

      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
        payload: testRecipes.recipe1,
      });

      expect(response.statusCode).toBe(403);
    });

    it('debería fallar con datos inválidos', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          // Sin nombre ni ingredientes requeridos
          description: 'Receta sin nombre',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/recipes', () => {
    it('debería listar recetas del grupo', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      // Crear recetas de prueba
      await createTestRecipe(group.id, testRecipes.recipe1);
      await createTestRecipe(group.id, testRecipes.recipe2);

      const response = await server.inject({
        method: 'GET',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('data');
      expect(body).toHaveProperty('pagination');
      expect(body.data.length).toBe(2);
      expect(body.data[0].group.id).toBe(group.id);
    });

    it('debería soportar búsqueda por nombre', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      await createTestRecipe(group.id, testRecipes.recipe1);
      await createTestRecipe(group.id, testRecipes.recipe2);

      const response = await server.inject({
        method: 'GET',
        url: `/api/recipes?search=${testRecipes.recipe1.name}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(1);
      expect(body.data[0].name).toBe(testRecipes.recipe1.name);
    });

    it('debería soportar paginación', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      
      await createTestRecipe(group.id, testRecipes.recipe1);
      await createTestRecipe(group.id, testRecipes.recipe2);

      const response = await server.inject({
        method: 'GET',
        url: '/api/recipes?page=1&limit=1',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.pagination.page).toBe(1);
      expect(body.pagination.limit).toBe(1);
      expect(body.data.length).toBe(1);
    });

    it('no debería mostrar recetas de otros grupos', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const { group: otherGroup } = await createAuthenticatedUserWithGroup(
        server,
        { email: 'other@example.com', password: 'password123', name: 'Other User' },
        'Other Group'
      );
      
      // Crear recetas en ambos grupos
      await createTestRecipe(group.id, testRecipes.recipe1);
      await createTestRecipe(otherGroup.id, testRecipes.recipe2);

      const response = await server.inject({
        method: 'GET',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.data.length).toBe(1);
      expect(body.data[0].name).toBe(testRecipes.recipe1.name);
    });
  });

  describe('GET /api/recipes/:id', () => {
    it('debería devolver una receta específica', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe = await createTestRecipe(group.id, testRecipes.recipe1);

      const response = await server.inject({
        method: 'GET',
        url: `/api/recipes/${recipe.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.id).toBe(recipe.id);
      expect(body.name).toBe(testRecipes.recipe1.name);
    });

    it('debería fallar para receta no encontrada', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'GET',
        url: '/api/recipes/nonexistent-id',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error', 'Not Found');
      expect(body).toHaveProperty('message', 'Receta no encontrada');
    });

    it('no debería mostrar recetas de otros grupos', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      const { group: otherGroup } = await createAuthenticatedUserWithGroup(
        server,
        { email: 'other@example.com', password: 'password123', name: 'Other User' },
        'Other Group'
      );
      
      const recipe = await createTestRecipe(otherGroup.id, testRecipes.recipe1);

      const response = await server.inject({
        method: 'GET',
        url: `/api/recipes/${recipe.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error', 'Not Found');
      expect(body).toHaveProperty('message', 'Receta no encontrada');
    });
  });

  describe('PUT /api/recipes/:id', () => {
    it('debería actualizar una receta correctamente', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe = await createTestRecipe(group.id, testRecipes.recipe1);

      const updatedData = {
        name: 'Nombre Actualizado',
        description: 'Descripción actualizada',
      };

      const response = await server.inject({
        method: 'PUT',
        url: `/api/recipes/${recipe.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: updatedData,
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body.name).toBe(updatedData.name);
      expect(body.description).toBe(updatedData.description);
    });

    it('debería fallar para receta de otro grupo', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      const { group: otherGroup } = await createAuthenticatedUserWithGroup(
        server,
        { email: 'other@example.com', password: 'password123', name: 'Other User' },
        'Other Group'
      );
      
      const recipe = await createTestRecipe(otherGroup.id, testRecipes.recipe1);

      const response = await server.inject({
        method: 'PUT',
        url: `/api/recipes/${recipe.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: { name: 'Nombre Actualizado' },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error', 'Not Found');
      expect(body).toHaveProperty('message', 'Receta no encontrada');
    });
  });

  describe('DELETE /api/recipes/:id', () => {
    it('debería eliminar una receta correctamente', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe = await createTestRecipe(group.id, testRecipes.recipe1);

      const response = await server.inject({
        method: 'DELETE',
        url: `/api/recipes/${recipe.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message');
      expect(body.message).toContain('eliminada exitosamente');
    });

    it('debería fallar para receta de otro grupo', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      const { group: otherGroup } = await createAuthenticatedUserWithGroup(
        server,
        { email: 'other@example.com', password: 'password123', name: 'Other User' },
        'Other Group'
      );
      
      const recipe = await createTestRecipe(otherGroup.id, testRecipes.recipe1);

      const response = await server.inject({
        method: 'DELETE',
        url: `/api/recipes/${recipe.id}`,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error', 'Not Found');
      expect(body).toHaveProperty('message', 'Receta no encontrada');
    });
  });
});
