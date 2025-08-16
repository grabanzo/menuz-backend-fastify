import { FastifyInstance } from 'fastify';
import { getTestServer, closeTestServer } from '../helpers/testServer';
import { testUsers, createTestUser } from '../helpers/testData';
import { testPrisma } from '../setup/setupTests';

describe('Auth Routes', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  describe('POST /api/auth/register', () => {
    it('debería registrar un nuevo usuario correctamente', async () => {
      const userData = testUsers.user1;

      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: userData,
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('user');
      expect(body).toHaveProperty('tokens');
      expect(body).toHaveProperty('message', 'Usuario registrado exitosamente');
      
      expect(body.user.email).toBe(userData.email);
      expect(body.user.name).toBe(userData.name);
      expect(body.user.isActive).toBe(true);
      expect(body.user).not.toHaveProperty('password'); // No debe exponer la contraseña
      
      expect(body.tokens).toHaveProperty('accessToken');
      expect(body.tokens).toHaveProperty('refreshToken');
    });

    it('debería fallar con email duplicado', async () => {
      // Crear usuario primero
      await createTestUser(testUsers.user1);

      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: testUsers.user1,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('error', 'Validation Error');
      expect(body).toHaveProperty('message', 'El email ya está registrado');
    });

    it('debería fallar con email inválido', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'invalid-email',
          password: 'password123',
          name: 'Test User',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('debería fallar con contraseña débil', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'test@example.com',
          password: '123', // Muy corta
          name: 'Test User',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('debería registrar usuario sin nombre', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'test-no-name@example.com',
          password: 'password123',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user.name).toBeNull();
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await createTestUser(testUsers.user1);
    });

    it('debería iniciar sesión con credenciales correctas', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: testUsers.user1.email,
          password: testUsers.user1.password,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('user');
      expect(body).toHaveProperty('tokens');
      expect(body).toHaveProperty('message', 'Login exitoso');
      
      expect(body.user.email).toBe(testUsers.user1.email);
      expect(body.tokens).toHaveProperty('accessToken');
      expect(body.tokens).toHaveProperty('refreshToken');
    });

    it('debería fallar con email incorrecto', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: 'wrong@example.com',
          password: testUsers.user1.password,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message', 'Credenciales inválidas');
    });

    it('debería fallar con contraseña incorrecta', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: testUsers.user1.email,
          password: 'wrongpassword',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message', 'Credenciales inválidas');
    });

    it('debería fallar con usuario inactivo', async () => {
      // Desactivar usuario
      const user = await testPrisma.user.findUnique({ 
        where: { email: testUsers.user1.email } 
      });
      await testPrisma.user.update({
        where: { id: user!.id },
        data: { isActive: false },
      });

      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: testUsers.user1.email,
          password: testUsers.user1.password,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message', 'Usuario inactivo');
    });
  });

  describe('POST /api/auth/refresh', () => {
    let refreshToken: string;

    beforeEach(async () => {
      const user = await createTestUser(testUsers.user1);
      
      // Login para obtener refresh token
      const loginResponse = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: testUsers.user1.email,
          password: testUsers.user1.password,
        },
      });

      const loginBody = JSON.parse(loginResponse.body);
      refreshToken = loginBody.tokens.refreshToken;
    });

    it('debería generar un nuevo access token con refresh token válido', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        payload: {
          refreshToken,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('accessToken');
      expect(body).toHaveProperty('message', 'Token refrescado exitosamente');
      expect(typeof body.accessToken).toBe('string');
    });

    it('debería fallar con refresh token inválido', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        payload: {
          refreshToken: 'invalid.token.here',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message', 'Token de refresco inválido');
    });
  });

  describe('GET /api/auth/profile', () => {
    let accessToken: string;
    let user: any;

    beforeEach(async () => {
      user = await createTestUser(testUsers.user1);
      
      // Login para obtener token
      const loginResponse = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: testUsers.user1.email,
          password: testUsers.user1.password,
        },
      });

      const loginBody = JSON.parse(loginResponse.body);
      accessToken = loginBody.tokens.accessToken;
    });

    it('debería devolver el perfil del usuario autenticado', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/auth/profile',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('user');
      expect(body.user.id).toBe(user.id);
      expect(body.user.email).toBe(user.email);
      expect(body.user.name).toBe(user.name);
    });

    it('debería fallar sin token de autorización', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/auth/profile',
      });

      expect(response.statusCode).toBe(401);
    });

    it('debería fallar con token inválido', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/api/auth/profile',
        headers: {
          Authorization: 'Bearer invalid.token',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    let accessToken: string;

    beforeEach(async () => {
      await createTestUser(testUsers.user1);
      
      // Login para obtener token
      const loginResponse = await server.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: testUsers.user1.email,
          password: testUsers.user1.password,
        },
      });

      const loginBody = JSON.parse(loginResponse.body);
      accessToken = loginBody.tokens.accessToken;
    });

    it('debería cerrar sesión correctamente', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/logout',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('message', 'Logout exitoso');
    });

    it('debería fallar sin token de autorización', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/api/auth/logout',
      });

      expect(response.statusCode).toBe(401);
    });
  });
});
