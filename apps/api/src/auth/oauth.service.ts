import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaClient, AuthProvider } from '@prisma/client';
import { TokenService, TokenPair } from './token.service.js';
import type { GoogleProfile } from './strategies/google.strategy.js';
import type { GithubProfile } from './strategies/github.strategy.js';

export interface OAuthDeviceInfo {
  ip?: string;
  userAgent?: string;
}

@Injectable()
export class OAuthService {
  constructor(
    private prisma: PrismaClient,
    private tokenService: TokenService
  ) {}

  /**
   * Handle Google OAuth callback
   */
  async handleGoogleCallback(
    profile: GoogleProfile,
    deviceInfo: OAuthDeviceInfo
  ): Promise<TokenPair> {
    return this.handleOAuthCallback(
      AuthProvider.GOOGLE,
      profile.id,
      profile.email,
      profile.name,
      deviceInfo
    );
  }

  /**
   * Handle GitHub OAuth callback
   */
  async handleGithubCallback(
    profile: GithubProfile,
    deviceInfo: OAuthDeviceInfo
  ): Promise<TokenPair> {
    return this.handleOAuthCallback(
      AuthProvider.GITHUB,
      profile.id,
      profile.email,
      profile.name,
      deviceInfo
    );
  }

  /**
   * Generic OAuth callback handler
   * - If identity exists, login
   * - If email matches existing user, link identity
   * - Otherwise, create new user + identity
   */
  private async handleOAuthCallback(
    provider: AuthProvider,
    providerUserId: string,
    email: string,
    name: string,
    deviceInfo: OAuthDeviceInfo
  ): Promise<TokenPair> {
    if (!email) {
      throw new UnauthorizedException('Email is required for OAuth login');
    }

    const normalizedEmail = email.toLowerCase();

    // Check if identity already exists
    const existingIdentity = await this.prisma.userIdentity.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      include: { user: true },
    });

    if (existingIdentity) {
      // Identity exists - just login
      if (existingIdentity.user.status !== 'ACTIVE') {
        throw new UnauthorizedException('Account is suspended');
      }

      return this.tokenService.generateTokenPair(
        existingIdentity.userId,
        existingIdentity.user.email,
        deviceInfo
      );
    }

    // Check if email matches existing user
    const existingUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      // Link identity to existing user
      // Note: Only do this if the OAuth email is verified by the provider
      await this.prisma.userIdentity.create({
        data: {
          userId: existingUser.id,
          provider,
          providerUserId,
          emailAtProvider: normalizedEmail,
        },
      });

      // Mark email as verified if not already
      if (!existingUser.emailVerifiedAt) {
        await this.prisma.user.update({
          where: { id: existingUser.id },
          data: { emailVerifiedAt: new Date() },
        });
      }

      return this.tokenService.generateTokenPair(
        existingUser.id,
        existingUser.email,
        deviceInfo
      );
    }

    // Create new user + identity
    const newUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        name,
        emailVerifiedAt: new Date(), // OAuth emails are verified
        identities: {
          create: {
            provider,
            providerUserId,
            emailAtProvider: normalizedEmail,
          },
        },
      },
    });

    return this.tokenService.generateTokenPair(
      newUser.id,
      newUser.email,
      deviceInfo
    );
  }
}
