import {
  Controller,
  Get,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiOperation, ApiResponse, ApiExcludeEndpoint } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { OAuthService } from './oauth.service.js';
import { Public } from '../common/decorators/public.decorator.js';
import type { GoogleProfile } from './strategies/google.strategy.js';
import type { GithubProfile } from './strategies/github.strategy.js';

@ApiTags('Auth')
@Controller('auth/oauth')
export class OAuthController {
  constructor(
    private oauthService: OAuthService,
    private configService: ConfigService
  ) {}

  // ============ GOOGLE ============

  @Get('google')
  @Public()
  @UseGuards(AuthGuard('google'))
  @ApiOperation({ summary: 'Initiate Google OAuth flow' })
  @ApiResponse({ status: 302, description: 'Redirects to Google login' })
  googleAuth() {
    // Guard redirects to Google
  }

  @Get('google/callback')
  @Public()
  @UseGuards(AuthGuard('google'))
  @ApiExcludeEndpoint()
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const profile = req.user as GoogleProfile;
    const tokens = await this.oauthService.handleGoogleCallback(profile, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });

    // Redirect to web app with tokens
    const webUrl = this.configService.get<string>('WEB_URL') || 'http://localhost:3000';
    const redirectUrl = new URL('/auth/callback', webUrl);
    redirectUrl.searchParams.set('accessToken', tokens.accessToken);
    redirectUrl.searchParams.set('refreshToken', tokens.refreshToken);
    redirectUrl.searchParams.set('expiresIn', String(tokens.expiresIn));

    return res.redirect(redirectUrl.toString());
  }

  // ============ GITHUB ============

  @Get('github')
  @Public()
  @UseGuards(AuthGuard('github'))
  @ApiOperation({ summary: 'Initiate GitHub OAuth flow' })
  @ApiResponse({ status: 302, description: 'Redirects to GitHub login' })
  githubAuth() {
    // Guard redirects to GitHub
  }

  @Get('github/callback')
  @Public()
  @UseGuards(AuthGuard('github'))
  @ApiExcludeEndpoint()
  async githubCallback(@Req() req: Request, @Res() res: Response) {
    const profile = req.user as GithubProfile;
    const tokens = await this.oauthService.handleGithubCallback(profile, {
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });

    // Redirect to web app with tokens
    const webUrl = this.configService.get<string>('WEB_URL') || 'http://localhost:3000';
    const redirectUrl = new URL('/auth/callback', webUrl);
    redirectUrl.searchParams.set('accessToken', tokens.accessToken);
    redirectUrl.searchParams.set('refreshToken', tokens.refreshToken);
    redirectUrl.searchParams.set('expiresIn', String(tokens.expiresIn));

    return res.redirect(redirectUrl.toString());
  }
}
