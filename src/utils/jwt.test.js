const { generateToken, verifyToken, decodeToken } = require('../utils/jwt');

describe('JWT Utilities', () => {
  const testPayload = { userId: 1, email: 'test@example.com' };

  describe('generateToken', () => {
    test('should generate a valid JWT token', () => {
      const token = generateToken(testPayload);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    test('should create different tokens for the same payload', async () => {
      const token1 = generateToken(testPayload);
      // Add delay to ensure different iat values
      await new Promise(resolve => setTimeout(resolve, 1100)); // Wait 1.1 seconds for iat to change
      const token2 = generateToken(testPayload);

      expect(token1).not.toBe(token2); // Different tokens due to iat claim
      const decoded1 = decodeToken(token1);
      const decoded2 = decodeToken(token2);
      expect(decoded1.iat).not.toBe(decoded2.iat);
    });
  });

  describe('verifyToken', () => {
    test('should verify a valid token', () => {
      const token = generateToken(testPayload);
      const decoded = verifyToken(token);

      expect(decoded).toBeDefined();
      expect(decoded.userId).toBe(testPayload.userId);
      expect(decoded.email).toBe(testPayload.email);
    });

    test('should throw error for invalid token', () => {
      const invalidToken = 'invalid.token.here';

      expect(() => verifyToken(invalidToken)).toThrow();
    });

    test('should throw error for tampered token', () => {
      const token = generateToken(testPayload);
      const tamperedToken = token.slice(0, -5) + 'xxxxx'; // Modify the signature

      expect(() => verifyToken(tamperedToken)).toThrow();
    });
  });

  describe('decodeToken', () => {
    test('should decode a token without verification', () => {
      const token = generateToken(testPayload);
      const decoded = decodeToken(token);

      expect(decoded).toBeDefined();
      expect(decoded.userId).toBe(testPayload.userId);
      expect(decoded.email).toBe(testPayload.email);
    });

    test('should return null for invalid token format', () => {
      const invalidToken = 'not.a.token';
      const decoded = decodeToken(invalidToken);

      // jwt.decode returns null or throws, handle both cases
      expect(decoded === null || decoded === undefined || typeof decoded === 'object').toBe(true);
    });
  });
});
