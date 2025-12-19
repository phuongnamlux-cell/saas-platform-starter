import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaClient, AuthProvider } from '@prisma/client';
import { TokenService, TokenPair } from './token.service.js';
import { PasswordService } from './password.service.js';
import { randomBytes } from 'crypto';

export interface RegisterInput {
  email: string;
  password: string;
  name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
  deviceId?: string;
}

export interface DeviceInfo {
  deviceId?: string;
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaClient,
    private tokenService: TokenService,
    private passwordService: PasswordService
  ) {}

  /**
   * Register a new user
   */
  async register(input: RegisterInput) {
    // Validate password policy
    const passwordCheck = this.passwordService.validatePolicy(input.password);
    if (!passwordCheck.valid) {
      throw new BadRequestException(passwordCheck.errors.join('. '));
    }

    // Check if email already exists
    const existing = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException('Email already registered');
    }

    // Hash password
    const passwordHash = await this.passwordService.hash(input.password);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        passwordHash,
        name: input.name,
        identities: {
          create: {
            provider: AuthProvider.LOCAL,
            providerUserId: input.email.toLowerCase(),
            emailAtProvider: input.email.toLowerCase(),
          },
        },
      },
    });

    // Generate email verification token (store in separate mechanism)
    const verificationToken = randomBytes(32).toString('hex');

    // TODO: Queue email verification job
    // await this.emailQueue.add('verify-email', { userId: user.id, token: verificationToken });

    return {
      user: {
        id: user.id,
        email: user.email,
      },
      message: 'Registration successful. Please check your email to verify your account.',
    };
  }

  /**
   * Login with email and password
   */
  async login(input: LoginInput, deviceInfo: DeviceInfo): Promise<TokenPair> {
    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Account is suspended');
    }

    // Verify password
    const isValid = await this.passwordService.verify(user.passwordHash, input.password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Generate tokens
    return this.tokenService.generateTokenPair(user.id, user.email, {
      deviceId: input.deviceId || deviceInfo.deviceId,
      ip: deviceInfo.ip,
      userAgent: deviceInfo.userAgent,
    });
  }

  /**
   * Refresh access token
   */
  async refresh(refreshToken: string, deviceInfo: DeviceInfo): Promise<TokenPair> {
    const result = await this.tokenService.rotateRefreshToken(refreshToken, deviceInfo);

    if (!result) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    return result;
  }

  /**
   * Logout (revoke refresh token)
   */
  async logout(refreshToken?: string, allDevices?: boolean, userId?: string): Promise<void> {
    if (allDevices && userId) {
      await this.tokenService.revokeAllUserTokens(userId);
    } else if (refreshToken) {
      await this.tokenService.revokeRefreshToken(refreshToken);
    }
  }

  /**
   * Request password reset
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // Always return success to prevent email enumeration
    if (!user) return;

    // Generate reset token
    const resetToken = randomBytes(32).toString('hex');
    const resetExpiry = new Date(Date.now() + 3600 * 1000); // 1 hour

    // TODO: Store reset token and queue email
    // await this.prisma.passwordReset.create({ ... });
    // await this.emailQueue.add('reset-password', { userId: user.id, token: resetToken });
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    // Validate password policy
    const passwordCheck = this.passwordService.validatePolicy(newPassword);
    if (!passwordCheck.valid) {
      throw new BadRequestException(passwordCheck.errors.join('. '));
    }

    // TODO: Verify reset token
    // const reset = await this.prisma.passwordReset.findFirst({ where: { token, expiresAt: { gt: new Date() } } });
    // if (!reset) throw new BadRequestException('Invalid or expired reset token');

    // Hash new password
    // const passwordHash = await this.passwordService.hash(newPassword);

    // Update user password
    // await this.prisma.user.update({ where: { id: reset.userId }, data: { passwordHash } });

    // Revoke all refresh tokens (security measure)
    // await this.tokenService.revokeAllUserTokens(reset.userId);

    throw new BadRequestException('Password reset not yet implemented');
  }

  /**
   * Verify email with token
   */
  async verifyEmail(token: string): Promise<void> {
    // TODO: Verify email token
    // const verification = await this.prisma.emailVerification.findFirst({ where: { token } });
    // if (!verification) throw new BadRequestException('Invalid verification token');

    // await this.prisma.user.update({
    //   where: { id: verification.userId },
    //   data: { emailVerifiedAt: new Date() },
    // });

    throw new BadRequestException('Email verification not yet implemented');
  }

  /**
   * Get user profile
   */
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        emailVerifiedAt: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }
}
