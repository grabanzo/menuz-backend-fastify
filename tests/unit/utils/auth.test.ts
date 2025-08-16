import { 
  hashPassword, 
  verifyPassword, 
  extractTokenFromHeader, 
  isValidEmail, 
  isValidPassword 
} from '../../../src/utils/auth';

describe('Auth Utils', () => {
  describe('hashPassword', () => {
    it('debería crear un hash válido de la contraseña', async () => {
      const password = 'testpassword123';
      const hash = await hashPassword(password);
      
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash).toMatch(/^\$2[aby]\$/); // bcrypt hash pattern
    });

    it('debería crear hashes diferentes para la misma contraseña', async () => {
      const password = 'testpassword123';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);
      
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyPassword', () => {
    it('debería verificar correctamente una contraseña válida', async () => {
      const password = 'testpassword123';
      const hash = await hashPassword(password);
      
      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('debería rechazar una contraseña inválida', async () => {
      const password = 'testpassword123';
      const wrongPassword = 'wrongpassword';
      const hash = await hashPassword(password);
      
      const isValid = await verifyPassword(wrongPassword, hash);
      expect(isValid).toBe(false);
    });
  });

  describe('extractTokenFromHeader', () => {
    it('debería extraer el token de un header válido', () => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
      const header = `Bearer ${token}`;
      
      const extracted = extractTokenFromHeader(header);
      expect(extracted).toBe(token);
    });

    it('debería retornar null para header inválido', () => {
      expect(extractTokenFromHeader('InvalidHeader')).toBeNull();
      expect(extractTokenFromHeader('Basic token')).toBeNull();
      expect(extractTokenFromHeader('Bearer')).toBeNull();
      expect(extractTokenFromHeader('')).toBeNull();
    });

    it('debería retornar null para header undefined', () => {
      expect(extractTokenFromHeader(undefined)).toBeNull();
    });
  });

  describe('isValidEmail', () => {
    it('debería validar emails correctos', () => {
      const validEmails = [
        'test@example.com',
        'user.name@domain.co.uk',
        'user+tag@example.org',
        'test123@test-domain.com',
      ];

      validEmails.forEach(email => {
        expect(isValidEmail(email)).toBe(true);
      });
    });

    it('debería rechazar emails incorrectos', () => {
      const invalidEmails = [
        'invalid-email',
        '@example.com',
        'test@',
        'test.example.com',
        '',
        'test@.com',
        'test@example',
        'test @example.com',
      ];

      invalidEmails.forEach(email => {
        expect(isValidEmail(email)).toBe(false);
      });
    });
  });

  describe('isValidPassword', () => {
    it('debería validar contraseñas correctas', () => {
      const validPasswords = [
        'password123',
        'Test123',
        'Complex1Pass',
        'simple1',
      ];

      validPasswords.forEach(password => {
        const result = isValidPassword(password);
        expect(result.isValid).toBe(true);
        expect(result.message).toBeUndefined();
      });
    });

    it('debería rechazar contraseñas muy cortas', () => {
      const result = isValidPassword('abc1');
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('La contraseña debe tener al menos 6 caracteres');
    });

    it('debería rechazar contraseñas muy largas', () => {
      const longPassword = 'a'.repeat(129) + '1';
      const result = isValidPassword(longPassword);
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('La contraseña no puede tener más de 128 caracteres');
    });

    it('debería rechazar contraseñas sin números', () => {
      const result = isValidPassword('passwordonly');
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('La contraseña debe contener al menos una letra y un número');
    });

    it('debería rechazar contraseñas sin letras', () => {
      const result = isValidPassword('123456789');
      expect(result.isValid).toBe(false);
      expect(result.message).toBe('La contraseña debe contener al menos una letra y un número');
    });
  });
});
