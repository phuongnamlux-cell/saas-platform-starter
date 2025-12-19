import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { InvitesService } from './invites.service.js';
import {
  InviteMemberDto,
  InviteResponseDto,
  MembershipResponseDto,
} from './dto/index.js';
import {
  JwtAuthGuard,
  OrgContextGuard,
  RbacGuard,
  CurrentUser,
  CurrentUserPayload,
  RequirePermissions,
  Public,
} from '../common/index.js';
import { PERMISSIONS } from '@saas/shared';

@ApiTags('Members')
@Controller()
export class InvitesController {
  constructor(private invitesService: InvitesService) {}

  // ============ Org-scoped invite management ============

  @Post('orgs/:orgId/invites')
  @UseGuards(JwtAuthGuard, OrgContextGuard, RbacGuard)
  @RequirePermissions(PERMISSIONS.MEMBER_INVITE)
  @ApiBearerAuth('bearer-auth')
  @ApiOperation({ summary: 'Create an invite for a new member' })
  @ApiResponse({ status: 201, type: InviteResponseDto })
  async create(
    @Param('orgId') orgId: string,
    @Body() dto: InviteMemberDto
  ): Promise<InviteResponseDto> {
    return this.invitesService.create(orgId, dto.email, dto.role);
  }

  @Get('orgs/:orgId/invites')
  @UseGuards(JwtAuthGuard, OrgContextGuard)
  @ApiBearerAuth('bearer-auth')
  @ApiOperation({ summary: 'List pending invites for organization' })
  @ApiResponse({ status: 200, type: [InviteResponseDto] })
  async list(@Param('orgId') orgId: string): Promise<InviteResponseDto[]> {
    return this.invitesService.findByOrg(orgId);
  }

  @Delete('orgs/:orgId/invites/:inviteId')
  @UseGuards(JwtAuthGuard, OrgContextGuard, RbacGuard)
  @RequirePermissions(PERMISSIONS.MEMBER_INVITE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('bearer-auth')
  @ApiOperation({ summary: 'Revoke a pending invite' })
  @ApiResponse({ status: 204 })
  async revoke(
    @Param('orgId') orgId: string,
    @Param('inviteId') inviteId: string
  ): Promise<void> {
    await this.invitesService.revoke(orgId, inviteId);
  }

  // ============ Public invite acceptance ============

  @Get('invites/:token')
  @Public()
  @ApiOperation({ summary: 'Get invite details by token' })
  @ApiResponse({ status: 200, type: InviteResponseDto })
  async getByToken(@Param('token') token: string): Promise<InviteResponseDto> {
    return this.invitesService.findByToken(token);
  }

  @Post('invites/:token/accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('bearer-auth')
  @ApiOperation({ summary: 'Accept an invite' })
  @ApiResponse({ status: 201, type: MembershipResponseDto })
  async accept(
    @Param('token') token: string,
    @CurrentUser() user: CurrentUserPayload
  ): Promise<MembershipResponseDto> {
    return this.invitesService.accept(token, user.userId);
  }
}
