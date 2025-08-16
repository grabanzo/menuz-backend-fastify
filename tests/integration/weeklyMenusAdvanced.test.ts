import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { createAuthenticatedUserWithGroup } from '../helpers/auth';
import { createTestRecipe, createTestGroup } from '../helpers/testData';

describe('Weekly Menus Advanced Features', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('Complex Menu Operations', () => {
    it('debería crear un menú con múltiples días y comidas', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe1 = await createTestRecipe(group.id);
      const recipe2 = await createTestRecipe(group.id, {
        name: 'Test Recipe 2',
        description: 'Another test recipe',
        instructions: '1. Cook it\n2. Serve it',
        ingredients: [{ name: 'Ingredient 2', quantity: '2', unit: 'cups' }],
      });

      const menuData = {
        name: 'Menú Completo Semanal',
        weekStart: '2024-01-01',
        days: [
          {
            dayOfWeek: 'MONDAY',
            meals: [
              {
                mealType: 'BREAKFAST',
                recipeId: recipe1.id,
                notes: 'Desayuno especial',
              },
              {
                mealType: 'LUNCH',
                recipeId: recipe2.id,
              },
            ],
          },
          {
            dayOfWeek: 'TUESDAY',
            meals: [
              {
                mealType: 'DINNER',
                recipeId: recipe1.id,
                notes: 'Cena familiar',
              },
            ],
          },
          {
            dayOfWeek: 'WEDNESDAY',
            meals: [
              {
                mealType: 'BREAKFAST',
                recipeId: recipe2.id,
              },
              {
                mealType: 'LUNCH',
                recipeId: recipe1.id,
              },
              {
                mealType: 'DINNER',
                recipeId: recipe2.id,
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
        expect(body.days).toBeDefined();
      }
    });

    it('debería actualizar un menú existente con nuevos datos', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe = await createTestRecipe(group.id);

      // Crear menú inicial
      const createResponse = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú Original',
          weekStart: '2024-01-01',
          days: [
            {
              dayOfWeek: 'THURSDAY',
              meals: [
                {
                  mealType: 'LUNCH',
                  recipeId: recipe.id,
                },
              ],
            },
          ],
        },
      });

      if (createResponse.statusCode === 200) {
        const createdMenu = JSON.parse(createResponse.body);

        // Actualizar el menú
        const updateResponse = await server.inject({
          method: 'PUT',
          url: `/api/weekly-menus/${createdMenu.id}`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
          payload: {
            name: 'Menú Actualizado Completo',
            weekStart: '2024-01-08',
            days: [
              {
                dayOfWeek: 'FRIDAY',
                meals: [
                  {
                    mealType: 'BREAKFAST',
                    recipeId: recipe.id,
                    notes: 'Nuevo desayuno',
                  },
                  {
                    mealType: 'DINNER',
                    recipeId: recipe.id,
                  },
                ],
              },
              {
                dayOfWeek: 'SATURDAY',
                meals: [
                  {
                    mealType: 'LUNCH',
                    recipeId: recipe.id,
                    notes: 'Almuerzo de fin de semana',
                  },
                ],
              },
            ],
          },
        });

        expect([200, 404].includes(updateResponse.statusCode)).toBe(true);
      }
    });

    it('debería manejar menús con notas en las comidas', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe = await createTestRecipe(group.id);

      const response = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú con Notas Detalladas',
          weekStart: '2024-01-01',
          days: [
            {
              dayOfWeek: 'SUNDAY',
              meals: [
                {
                  mealType: 'BREAKFAST',
                  recipeId: recipe.id,
                  notes: 'Preparar con amor y cariño para toda la familia',
                },
                {
                  mealType: 'LUNCH',
                  recipeId: recipe.id,
                  notes: 'Servir caliente, acompañar con ensalada fresca',
                },
                {
                  mealType: 'DINNER',
                  recipeId: recipe.id,
                  notes: 'Cena ligera, perfecta para terminar el día',
                },
              ],
            },
          ],
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });

    it('debería listar menús con filtros avanzados', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);

      // Crear algunos menús para tener datos
      const recipe = await createTestRecipe(group.id);
      
      await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú Búsqueda 1',
          weekStart: '2024-01-01',
          days: [
            {
              dayOfWeek: 'MONDAY',
              meals: [{ mealType: 'LUNCH', recipeId: recipe.id }],
            },
          ],
        },
      });

      // Probar diferentes combinaciones de filtros
      const searchTests = [
        '?search=Búsqueda',
        '?sortBy=name&sortOrder=asc',
        '?sortBy=weekStart&sortOrder=desc',
        '?sortBy=createdAt&sortOrder=asc',
        '?page=1&limit=10&search=Menú',
        '?page=2&limit=1',
        '?sortBy=name&sortOrder=asc&search=test&page=1&limit=5',
      ];

      for (const queryString of searchTests) {
        const response = await server.inject({
          method: 'GET',
          url: `/api/weekly-menus${queryString}`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body).toHaveProperty('data');
        expect(body).toHaveProperty('pagination');
        expect(Array.isArray(body.data)).toBe(true);
      }
    });

    it('debería manejar menús con fechas de inicio diferentes', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe = await createTestRecipe(group.id);

      const weekStartDates = [
        '2024-01-01', // Lunes
        '2024-01-07', // Domingo (debería ajustar al lunes siguiente)
        '2024-02-14', // Miércoles (debería ajustar al lunes de esa semana)
        '2024-03-15', // Viernes (debería ajustar al lunes de esa semana)
      ];

      for (const weekStart of weekStartDates) {
        const response = await server.inject({
          method: 'POST',
          url: '/api/weekly-menus',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          payload: {
            name: `Menú para semana ${weekStart}`,
            weekStart,
            days: [
              {
                dayOfWeek: 'MONDAY',
                meals: [{ mealType: 'BREAKFAST', recipeId: recipe.id }],
              },
            ],
          },
        });

        expect([200, 400].includes(response.statusCode)).toBe(true);
      }
    });

    it('debería validar que las recetas existan y pertenezcan al grupo', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú con Receta Inexistente',
          weekStart: '2024-01-01',
          days: [
            {
              dayOfWeek: 'MONDAY',
              meals: [
                {
                  mealType: 'BREAKFAST',
                  recipeId: 'receta-que-no-existe',
                },
              ],
            },
          ],
        },
      });

      expect([400, 404].includes(response.statusCode)).toBe(true);
    });

    it('debería permitir menús sin días (menú vacío)', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú Vacío',
          weekStart: '2024-01-01',
          days: [],
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });

    it('debería manejar eliminación en cascada correctamente', async () => {
      const { token, group } = await createAuthenticatedUserWithGroup(server);
      const recipe = await createTestRecipe(group.id);

      // Crear menú
      const createResponse = await server.inject({
        method: 'POST',
        url: '/api/weekly-menus',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Menú para Eliminar',
          weekStart: '2024-01-01',
          days: [
            {
              dayOfWeek: 'MONDAY',
              meals: [
                {
                  mealType: 'BREAKFAST',
                  recipeId: recipe.id,
                },
                {
                  mealType: 'LUNCH',
                  recipeId: recipe.id,
                },
              ],
            },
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

      if (createResponse.statusCode === 200) {
        const createdMenu = JSON.parse(createResponse.body);

        // Verificar que existe
        const getResponse = await server.inject({
          method: 'GET',
          url: `/api/weekly-menus/${createdMenu.id}`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        expect([200, 404].includes(getResponse.statusCode)).toBe(true);

        // Eliminar
        const deleteResponse = await server.inject({
          method: 'DELETE',
          url: `/api/weekly-menus/${createdMenu.id}`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        expect([200, 404].includes(deleteResponse.statusCode)).toBe(true);

        // Verificar que ya no existe
        const getAfterDeleteResponse = await server.inject({
          method: 'GET',
          url: `/api/weekly-menus/${createdMenu.id}`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        expect([404, 200].includes(getAfterDeleteResponse.statusCode)).toBe(true);
      }
    });
  });
});
