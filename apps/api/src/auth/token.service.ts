import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { randomBytes, createHash } from 'crypto';

export interface TokenPayload {
  userId: string;
  email: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

@Injectable()
export class TokenService {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaClient
  ) {}

  /**
   * Generate access token
   */
  generateAccessToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload);
  }

  /**
   * Generate refresh token (random bytes, not JWT)
   */
  generateRefreshToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Hash refresh token for storage
   */
  async hashRefreshToken(token: string): Promise<string> {
    return argon2.hash(token, {
      type: argon2.argon2id,
    });
  }

  /**
   * Create a fingerprint hash for token comparison
   */
  fingerprintToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Generate token pair and store refresh token
   */
  async generateTokenPair(
    userId: string,
    email: string,
    deviceInfo: { deviceId?: string; ip?: string; userAgent?: string }
  ): Promise<TokenPair> {
    const accessToken = this.generateAccessToken({ userId, email });
    const refreshToken = this.generateRefreshToken();
    const tokenHash = await this.hashRefreshToken(refreshToken);

    // Calculate expiry
    const refreshTtl = this.configService.get<string>('JWT_REFRESH_TTL') || '7d';
    const expiresAt = this.calculateExpiry(refreshTtl);

    // Store refresh token
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        deviceId: deviceInfo.deviceId,
        ip: deviceInfo.ip,
        userAgent: deviceInfo.userAgent,
        expiresAt,
      },
    });

    // Calculate access token expiry in seconds
    const accessTtl = this.configService.get<string>('JWT_ACCESS_TTL') || '15m';
    const expiresIn = this.ttlToSeconds(accessTtl);

    return {
      accessToken,
      refreshToken,
      expiresIn,
    };
  }

  /**
   * Verify and rotate refresh token
   */
  async rotateRefreshToken(
    oldRefreshToken: string,
    deviceInfo: { deviceId?: string; ip?: string; userAgent?: string }
  ): Promise<TokenPair | null> {
    // Find all non-revoked tokens for comparison
    const tokens = await this.prisma.refreshToken.findMany({
      where: {
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    // Find matching token
    let matchedToken = null;
    for (const token of tokens) {
      const isMatch = await argon2.verify(token.tokenHash, oldRefreshToken);
      if (isMatch) {
        matchedToken = token;
        break;
      }
    }

    if (!matchedToken) {
      return null;
    }

    // Revoke old token
    await this.prisma.refreshToken.update({
      where: { id: matchedToken.id },
      data: { revokedAt: new Date() },
    });

    // Generate new token pair
    return this.generateTokenPair(matchedToken.userId, matchedToken.user.email, deviceInfo);
  }

  /**
   * Revoke a refresh token
   */
  async revokeRefreshToken(refreshToken: string): Promise<boolean> {
    const tokens = await this.prisma.refreshToken.findMany({
      where: {
        revokedAt: null,
      },
    });

    for (const token of tokens) {
      const isMatch = await argon2.verify(token.tokenHash, refreshToken);
      if (isMatch) {
        await this.prisma.refreshToken.update({
          where: { id: token.id },
          data: { revokedAt: new Date() },
        });
        return true;
      }
    }

    return false;
  }

  /**
   * Revoke all refresh tokens for a user
   */
  async revokeAllUserTokens(userId: string): Promise<number> {
    const result = await this.prisma.refreshToken.updateMany({
      where: {
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    return result.count;
  }

  /**
   * Verify access token
   */
  verifyAccessToken(token: string): TokenPayload | null {
    try {
      return this.jwtService.verify<TokenPayload>(token);
    } catch {
      return null;
    }
  }

  private calculateExpiry(ttl: string): Date {
    const seconds = this.ttlToSeconds(ttl);
    return new Date(Date.now() + seconds * 1000);
  }

  private ttlToSeconds(ttl: string): number {
    const match = ttl.match(/^(\d+)([smhd])$/);
    if (!match) return 900; // default 15m

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 3600;
      case 'd':
        return value * 86400;
      default:
        return 900;
    }
  }
}
