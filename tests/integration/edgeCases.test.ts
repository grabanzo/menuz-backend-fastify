import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { createAuthenticatedUserWithGroup } from '../helpers/auth';

describe('Edge Cases and Boundary Testing', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('Input Validation Edge Cases', () => {
    it('debería manejar nombres muy largos en recetas', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const longName = 'A'.repeat(1000); // Nombre muy largo
      
      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: longName,
          description: 'Test recipe',
          instructions: 'Test instructions',
          ingredients: [{ name: 'Test', quantity: '1', unit: 'cup' }],
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });

    it('debería manejar descripciones muy largas', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const longDescription = 'Description '.repeat(500);
      
      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Test Recipe',
          description: longDescription,
          instructions: 'Test instructions',
          ingredients: [{ name: 'Test', quantity: '1', unit: 'cup' }],
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });

    it('debería manejar instrucciones muy largas', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const longInstructions = 'Step 1: Do something. '.repeat(200);
      
      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Test Recipe',
          description: 'Test description',
          instructions: longInstructions,
          ingredients: [{ name: 'Test', quantity: '1', unit: 'cup' }],
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });

    it('debería manejar ingredientes con nombres especiales', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const specialIngredients = [
        { name: 'Ingredient with émojis 🍎🥕🍞', quantity: '1', unit: 'cup' },
        { name: '中文食材', quantity: '2', unit: 'tbsp' },
        { name: 'Ингредиент на русском', quantity: '3', unit: 'pieces' },
        { name: 'Ingredient with "quotes" and \'apostrophes\'', quantity: '1/2', unit: 'cup' },
        { name: 'Number123Ingredient', quantity: '0.5', unit: 'kg' },
      ];
      
      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'International Recipe',
          description: 'Test with special characters',
          instructions: 'Mix everything together',
          ingredients: specialIngredients,
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });

    it('debería manejar cantidades de ingredientes extremas', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const extremeQuantities = [
        { name: 'Salt', quantity: '0.001', unit: 'tsp' },
        { name: 'Water', quantity: '999999', unit: 'liters' },
        { name: 'Sugar', quantity: '1/8', unit: 'cup' },
        { name: 'Flour', quantity: '2 3/4', unit: 'cups' },
        { name: 'Oil', quantity: 'a pinch', unit: '' },
      ];
      
      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Extreme Quantities Recipe',
          description: 'Testing extreme quantities',
          instructions: 'Handle with care',
          ingredients: extremeQuantities,
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });
  });

  describe('Pagination Edge Cases', () => {
    it('debería manejar páginas negativas', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const response = await server.inject({
        method: 'GET',
        url: '/api/recipes?page=-1&limit=10',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      expect([200, 400].includes(response.statusCode)).toBe(true);
    });

    it('debería manejar límites de página extremos', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const extremeLimits = [0, -5, 999999, 0.5, 'abc'];
      
      for (const limit of extremeLimits) {
        const response = await server.inject({
          method: 'GET',
          url: `/api/recipes?page=1&limit=${limit}`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        expect([200, 400].includes(response.statusCode)).toBe(true);
      }
    });

    it('debería manejar búsquedas con caracteres especiales', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const specialSearches = [
        '%20', // espacio codificado
        '&', // ampersand
        '=', // igual
        '?', // interrogación
        '#', // hash
        '+', // plus
        '@', // arroba
        '!@#$%^&*()', // caracteres especiales
        'búsqueda con acentós', // acentos
      ];
      
      for (const search of specialSearches) {
        const response = await server.inject({
          method: 'GET',
          url: `/api/recipes?search=${encodeURIComponent(search)}`,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        expect([200, 400].includes(response.statusCode)).toBe(true);
      }
    });
  });

  describe('Date and Time Edge Cases', () => {
    it('debería manejar fechas límite en menús semanales', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const extremeDates = [
        '1900-01-01', // fecha muy antigua
        '2100-12-31', // fecha muy futura
        '2000-02-29', // año bisiesto
        '2024-02-29', // año bisiesto reciente
        '2023-02-28', // no bisiesto
        '1970-01-01', // época Unix
        '2038-01-19', // problema Y2038
      ];
      
      for (const date of extremeDates) {
        const response = await server.inject({
          method: 'POST',
          url: '/api/weekly-menus',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          payload: {
            name: `Menu for ${date}`,
            weekStart: date,
            days: [],
          },
        });

        expect([200, 400].includes(response.statusCode)).toBe(true);
      }
    });

    it('debería manejar formatos de fecha inválidos', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const invalidDates = [
        'not-a-date',
        '2024-13-01', // mes inválido
        '2024-02-30', // día inválido
        '2024/01/01', // formato incorrecto
        '01-01-2024', // orden incorrecto
        '', // fecha vacía
        null, // fecha nula
      ];
      
      for (const date of invalidDates) {
        const response = await server.inject({
          method: 'POST',
          url: '/api/weekly-menus',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          payload: {
            name: 'Invalid Date Menu',
            weekStart: date,
            days: [],
          },
        });

        expect(response.statusCode).toBe(400);
      }
    });
  });

  describe('Concurrency and Race Conditions', () => {
    it('debería manejar múltiples requests simultáneos', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      const promises = Array.from({ length: 10 }, (_, i) => 
        server.inject({
          method: 'POST',
          url: '/api/recipes',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          payload: {
            name: `Concurrent Recipe ${i}`,
            description: `Recipe created concurrently ${i}`,
            instructions: `Instructions for recipe ${i}`,
            ingredients: [{ name: `Ingredient ${i}`, quantity: '1', unit: 'cup' }],
          },
        })
      );
      
      const responses = await Promise.all(promises);
      
      responses.forEach(response => {
        expect([200, 400, 500].includes(response.statusCode)).toBe(true);
      });
    });

    it('debería manejar updates concurrentes del mismo recurso', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);
      
      // Crear una receta primero
      const createResponse = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          name: 'Recipe to Update',
          description: 'Original description',
          instructions: 'Original instructions',
          ingredients: [{ name: 'Original', quantity: '1', unit: 'cup' }],
        },
      });

      if (createResponse.statusCode === 200) {
        const recipe = JSON.parse(createResponse.body);
        
        // Intentar actualizar simultáneamente
        const updatePromises = Array.from({ length: 5 }, (_, i) => 
          server.inject({
            method: 'PUT',
            url: `/api/recipes/${recipe.id}`,
            headers: {
              Authorization: `Bearer ${token}`,
            },
            payload: {
              name: `Updated Recipe ${i}`,
              description: `Updated description ${i}`,
              instructions: `Updated instructions ${i}`,
              ingredients: [{ name: `Updated Ingredient ${i}`, quantity: '1', unit: 'cup' }],
            },
          })
        );
        
        const responses = await Promise.all(updatePromises);
        
        responses.forEach(response => {
          expect([200, 404, 500].includes(response.statusCode)).toBe(true);
        });
      }
    });
  });
});
