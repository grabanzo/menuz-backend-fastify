import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';

describe('Health Routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('GET /api/health', () => {
    it('debería devolver status OK', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/health',
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('status', 'OK');
      expect(body).toHaveProperty('timestamp');
      expect(body).toHaveProperty('uptime');
      expect(typeof body.uptime).toBe('number');
    });
  });

  describe('GET /api/health/db', () => {
    it('debería verificar conexión con la base de datos', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/health/db',
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('status', 'OK');
      expect(body).toHaveProperty('database', 'Connected');
      expect(body).toHaveProperty('timestamp');
    });
  });
});
