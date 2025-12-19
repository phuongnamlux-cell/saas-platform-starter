import { BadRequestException, ConflictException, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { AuthService } from '../auth.service.js';
import { TokenService } from '../token.service.js';
import { PasswordService } from '../password.service.js';
import { PrismaClient } from '@prisma/client';

describe('AuthService', () => {
  let authService: AuthService;
  let mockPrisma: jest.Mocked<PrismaClient>;
  let mockTokenService: jest.Mocked<TokenService>;
  let mockPasswordService: jest.Mocked<PasswordService>;

  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    passwordHash: 'hashed-password',
    name: 'Test User',
    status: 'ACTIVE',
    emailVerifiedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTokenPair = {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    expiresIn: 900,
  };

  beforeEach(() => {
    mockPrisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    } as unknown as jest.Mocked<PrismaClient>;

    mockTokenService = {
      generateTokenPair: jest.fn(),
      rotateRefreshToken: jest.fn(),
      revokeRefreshToken: jest.fn(),
      revokeAllUserTokens: jest.fn(),
    } as unknown as jest.Mocked<TokenService>;

    mockPasswordService = {
      validatePolicy: jest.fn(),
      hash: jest.fn(),
      verify: jest.fn(),
    } as unknown as jest.Mocked<PasswordService>;

    authService = new AuthService(mockPrisma, mockTokenService, mockPasswordService);
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      mockPasswordService.validatePolicy.mockReturnValue({ valid: true, errors: [] });
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(null);
      mockPasswordService.hash.mockResolvedValue('hashed-password');
      mockPrisma.user.create = jest.fn().mockResolvedValue(mockUser);

      const result = await authService.register({
        email: 'test@example.com',
        password: 'TestPassword123',
        name: 'Test User',
      });

      expect(result.user.id).toBe(mockUser.id);
      expect(result.user.email).toBe(mockUser.email);
      expect(result.message).toContain('Registration successful');
    });

    it('should throw BadRequestException for invalid password policy', async () => {
      mockPasswordService.validatePolicy.mockReturnValue({
        valid: false,
        errors: ['Password must be at least 8 characters'],
      });

      await expect(
        authService.register({
          email: 'test@example.com',
          password: 'short',
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException if email already exists', async () => {
      mockPasswordService.validatePolicy.mockReturnValue({ valid: true, errors: [] });
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(mockUser);

      await expect(
        authService.register({
          email: 'test@example.com',
          password: 'TestPassword123',
        })
      ).rejects.toThrow(ConflictException);
    });

    it('should normalize email to lowercase', async () => {
      mockPasswordService.validatePolicy.mockReturnValue({ valid: true, errors: [] });
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(null);
      mockPasswordService.hash.mockResolvedValue('hashed-password');
      mockPrisma.user.create = jest.fn().mockResolvedValue(mockUser);

      await authService.register({
        email: 'TEST@EXAMPLE.COM',
        password: 'TestPassword123',
      });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
      });
    });
  });

  describe('login', () => {
    const deviceInfo = { ip: '127.0.0.1', userAgent: 'test' };

    it('should login successfully with valid credentials', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(mockUser);
      mockPasswordService.verify.mockResolvedValue(true);
      mockTokenService.generateTokenPair.mockResolvedValue(mockTokenPair);

      const result = await authService.login(
        { email: 'test@example.com', password: 'TestPassword123' },
        deviceInfo
      );

      expect(result).toEqual(mockTokenPair);
      expect(mockTokenService.generateTokenPair).toHaveBeenCalledWith(
        mockUser.id,
        mockUser.email,
        expect.any(Object)
      );
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(null);

      await expect(
        authService.login({ email: 'test@example.com', password: 'password' }, deviceInfo)
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for invalid password', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(mockUser);
      mockPasswordService.verify.mockResolvedValue(false);

      await expect(
        authService.login({ email: 'test@example.com', password: 'wrong-password' }, deviceInfo)
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for suspended account', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue({
        ...mockUser,
        status: 'SUSPENDED',
      });

      await expect(
        authService.login({ email: 'test@example.com', password: 'TestPassword123' }, deviceInfo)
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for user without password', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue({
        ...mockUser,
        passwordHash: null,
      });

      await expect(
        authService.login({ email: 'test@example.com', password: 'TestPassword123' }, deviceInfo)
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    const deviceInfo = { ip: '127.0.0.1' };

    it('should refresh token successfully', async () => {
      mockTokenService.rotateRefreshToken.mockResolvedValue(mockTokenPair);

      const result = await authService.refresh('valid-refresh-token', deviceInfo);

      expect(result).toEqual(mockTokenPair);
    });

    it('should throw UnauthorizedException for invalid refresh token', async () => {
      mockTokenService.rotateRefreshToken.mockResolvedValue(null);

      await expect(authService.refresh('invalid-token', deviceInfo)).rejects.toThrow(
        UnauthorizedException
      );
    });
  });

  describe('logout', () => {
    it('should revoke specific refresh token', async () => {
      mockTokenService.revokeRefreshToken.mockResolvedValue(true);

      await authService.logout('refresh-token', false, undefined);

      expect(mockTokenService.revokeRefreshToken).toHaveBeenCalledWith('refresh-token');
    });

    it('should revoke all user tokens when allDevices is true', async () => {
      mockTokenService.revokeAllUserTokens.mockResolvedValue(5);

      await authService.logout(undefined, true, 'user-123');

      expect(mockTokenService.revokeAllUserTokens).toHaveBeenCalledWith('user-123');
    });

    it('should not throw when no token provided', async () => {
      await expect(authService.logout(undefined, false, undefined)).resolves.not.toThrow();
    });
  });

  describe('forgotPassword', () => {
    it('should complete without error for existing user', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(mockUser);

      await expect(authService.forgotPassword('test@example.com')).resolves.not.toThrow();
    });

    it('should complete without error for non-existent user (prevent enumeration)', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(null);

      await expect(authService.forgotPassword('nonexistent@example.com')).resolves.not.toThrow();
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const profileData = {
        id: mockUser.id,
        email: mockUser.email,
        name: mockUser.name,
        emailVerifiedAt: null,
        createdAt: mockUser.createdAt,
      };
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(profileData);

      const result = await authService.getProfile('user-123');

      expect(result).toEqual(profileData);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      mockPrisma.user.findUnique = jest.fn().mockResolvedValue(null);

      await expect(authService.getProfile('non-existent')).rejects.toThrow(NotFoundException);
    });
  });
});
