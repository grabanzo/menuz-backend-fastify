import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { createAuthenticatedUserWithGroup } from '../helpers/auth';

describe('Error Handling', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('Global Error Handler', () => {
    it('debería manejar errores 404 para rutas no existentes', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/nonexistent-route',
      });

      expect(response.statusCode).toBe(404);
    });

    it('debería manejar métodos HTTP no soportados', async () => {
      const response = await server.inject({
        method: 'PATCH',
        url: '/api/health',
      });

      expect(response.statusCode).toBe(404);
    });

    it('debería manejar payloads malformados', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        payload: '{"malformed": json}', // JSON inválido
      });

      expect(response.statusCode).toBe(400);
    });

    it('debería manejar headers de autorización malformados', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: {
          Authorization: 'InvalidHeaderFormat',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería manejar tokens JWT expirados/malformados', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: {
          Authorization: 'Bearer invalid.jwt.token',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('Validation Errors', () => {
    it('debería validar emails con formato incorrecto', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'not-an-email',
          password: 'password123',
          name: 'Test User',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('debería validar contraseñas muy cortas', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'test@example.com',
          password: '123',
          name: 'Test User',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('debería validar campos requeridos faltantes', async () => {
      const { token } = await createAuthenticatedUserWithGroup(server);

      const response = await server.inject({
        method: 'POST',
        url: '/api/recipes',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        payload: {
          // Falta el campo 'name' requerido
          description: 'Test recipe',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('Rate Limiting', () => {
    it('debería permitir requests normales', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/health',
      });

      expect(response.statusCode).toBe(200);
    });
  });
});
