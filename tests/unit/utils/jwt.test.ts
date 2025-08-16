import { FastifyInstance } from 'fastify';
import { generateTokens, verifyToken, verifyRefreshToken, refreshAccessToken } from '../../../src/utils/jwt';
import { getTestServer, closeTestServer } from '../../helpers/testServer';

describe('JWT Utils', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await getTestServer();
  });

  afterAll(async () => {
    await closeTestServer(server);
  });

  const testPayload = {
    userId: 'test-user-id',
    email: 'test@example.com',
  };

  describe('generateTokens', () => {
    it('debería generar tokens válidos', async () => {
      const tokens = await generateTokens(server, testPayload);

      expect(tokens).toHaveProperty('accessToken');
      expect(tokens).toHaveProperty('refreshToken');
      expect(typeof tokens.accessToken).toBe('string');
      expect(typeof tokens.refreshToken).toBe('string');
      expect(tokens.accessToken.length).toBeGreaterThan(0);
      expect(tokens.refreshToken.length).toBeGreaterThan(0);
    });

    it('debería generar tokens diferentes en cada llamada', async () => {
      const tokens1 = await generateTokens(server, testPayload);
      
      // Agregar un pequeño delay para asegurar timestamps diferentes
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const tokens2 = await generateTokens(server, testPayload);

      expect(tokens1.accessToken).not.toBe(tokens2.accessToken);
      expect(tokens1.refreshToken).not.toBe(tokens2.refreshToken);
    });
  });

  describe('verifyToken', () => {
    it('debería verificar un token válido', async () => {
      const { accessToken } = await generateTokens(server, testPayload);
      
      const decoded = await verifyToken(server, accessToken);
      
      expect(decoded).toBeTruthy();
      expect(decoded?.userId).toBe(testPayload.userId);
      expect(decoded?.email).toBe(testPayload.email);
      expect(decoded?.iat).toBeDefined();
      expect(decoded?.exp).toBeDefined();
    });

    it('debería retornar null para token inválido', async () => {
      const invalidToken = 'invalid.token.here';
      
      const decoded = await verifyToken(server, invalidToken);
      
      expect(decoded).toBeNull();
    });

    it('debería retornar null para token malformado', async () => {
      const malformedToken = 'not-a-jwt';
      
      const decoded = await verifyToken(server, malformedToken);
      
      expect(decoded).toBeNull();
    });
  });

  describe('verifyRefreshToken', () => {
    it('debería verificar un refresh token válido', async () => {
      const { refreshToken } = await generateTokens(server, testPayload);
      
      const decoded = await verifyRefreshToken(server, refreshToken);
      
      expect(decoded).toBeTruthy();
      expect(decoded?.userId).toBe(testPayload.userId);
    });

    it('debería retornar null para refresh token inválido', async () => {
      const invalidToken = 'invalid.refresh.token';
      
      const decoded = await verifyRefreshToken(server, invalidToken);
      
      expect(decoded).toBeNull();
    });
  });

  describe('refreshAccessToken', () => {
    it('debería generar un nuevo access token con refresh token válido', async () => {
      const { refreshToken } = await generateTokens(server, testPayload);
      
      const newAccessToken = await refreshAccessToken(server, refreshToken, testPayload);
      
      expect(newAccessToken).toBeTruthy();
      expect(typeof newAccessToken).toBe('string');
      
      // Verificar que el nuevo token es válido
      const decoded = await verifyToken(server, newAccessToken!);
      expect(decoded?.userId).toBe(testPayload.userId);
      expect(decoded?.email).toBe(testPayload.email);
    });

    it('debería retornar null para refresh token inválido', async () => {
      const invalidToken = 'invalid.refresh.token';
      
      const newAccessToken = await refreshAccessToken(server, invalidToken, testPayload);
      
      expect(newAccessToken).toBeNull();
    });

    it('debería retornar null si el userId no coincide', async () => {
      const { refreshToken } = await generateTokens(server, testPayload);
      const wrongPayload = { ...testPayload, userId: 'different-user' };
      
      const newAccessToken = await refreshAccessToken(server, refreshToken, wrongPayload);
      
      expect(newAccessToken).toBeNull();
    });
  });
});
