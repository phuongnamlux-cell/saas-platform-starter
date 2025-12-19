import { PasswordService } from '../password.service.js';

describe('PasswordService', () => {
  let passwordService: PasswordService;

  beforeEach(() => {
    passwordService = new PasswordService();
  });

  describe('hash', () => {
    it('should hash a password', async () => {
      const password = 'TestPassword123';
      const hash = await passwordService.hash(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it('should generate different hashes for same password', async () => {
      const password = 'TestPassword123';
      const hash1 = await passwordService.hash(password);
      const hash2 = await passwordService.hash(password);

      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verify', () => {
    it('should verify correct password', async () => {
      const password = 'TestPassword123';
      const hash = await passwordService.hash(password);

      const isValid = await passwordService.verify(hash, password);

      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'TestPassword123';
      const hash = await passwordService.hash(password);

      const isValid = await passwordService.verify(hash, 'WrongPassword123');

      expect(isValid).toBe(false);
    });

    it('should return false for invalid hash', async () => {
      const isValid = await passwordService.verify('invalid-hash', 'password');

      expect(isValid).toBe(false);
    });
  });

  describe('validatePolicy', () => {
    it('should accept valid password', () => {
      const result = passwordService.validatePolicy('TestPass1');

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject password shorter than 8 characters', () => {
      const result = passwordService.validatePolicy('Test1');

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must be at least 8 characters');
    });

    it('should reject password longer than 128 characters', () => {
      const longPassword = 'A'.repeat(129) + 'a1';
      const result = passwordService.validatePolicy(longPassword);

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must be at most 128 characters');
    });

    it('should reject password without uppercase letter', () => {
      const result = passwordService.validatePolicy('testpass1');

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });

    it('should reject password without lowercase letter', () => {
      const result = passwordService.validatePolicy('TESTPASS1');

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });

    it('should reject password without number', () => {
      const result = passwordService.validatePolicy('TestPasss');

      expect(result.valid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should return all applicable errors', () => {
      const result = passwordService.validatePolicy('short');

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(1);
      expect(result.errors).toContain('Password must be at least 8 characters');
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should accept password at exactly 8 characters', () => {
      const result = passwordService.validatePolicy('TestPas1');

      expect(result.valid).toBe(true);
    });

    it('should accept password at exactly 128 characters', () => {
      const password = 'T' + 'e'.repeat(125) + '1A';
      const result = passwordService.validatePolicy(password);

      expect(result.valid).toBe(true);
    });
  });
});
