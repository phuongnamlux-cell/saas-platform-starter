import {
  Controller,
  Get,
  Patch,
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
import { MembersService } from './members.service.js';
import {
  UpdateMemberRoleDto,
  MembershipResponseDto,
} from './dto/index.js';
import {
  JwtAuthGuard,
  OrgContextGuard,
  RbacGuard,
  CurrentUser,
  CurrentUserPayload,
  CurrentOrg,
  OrgContext,
  RequirePermissions,
} from '../common/index.js';
import { PERMISSIONS } from '@saas/shared';

@ApiTags('Members')
@Controller('orgs/:orgId/members')
@UseGuards(JwtAuthGuard, OrgContextGuard)
@ApiBearerAuth('bearer-auth')
export class MembersController {
  constructor(private membersService: MembersService) {}

  @Get()
  @ApiOperation({ summary: 'List organization members' })
  @ApiResponse({ status: 200, type: [MembershipResponseDto] })
  async list(@Param('orgId') orgId: string): Promise<MembershipResponseDto[]> {
    return this.membersService.findByOrg(orgId);
  }

  @Get(':userId')
  @ApiOperation({ summary: 'Get a specific member' })
  @ApiResponse({ status: 200, type: MembershipResponseDto })
  async findOne(
    @Param('orgId') orgId: string,
    @Param('userId') userId: string
  ): Promise<MembershipResponseDto> {
    return this.membersService.findOne(orgId, userId);
  }

  @Patch(':userId')
  @UseGuards(RbacGuard)
  @RequirePermissions(PERMISSIONS.MEMBER_INVITE) // Using invite permission for role management
  @ApiOperation({ summary: 'Update member role' })
  @ApiResponse({ status: 200, type: MembershipResponseDto })
  async updateRole(
    @Param('orgId') orgId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateMemberRoleDto,
    @CurrentOrg() org: OrgContext
  ): Promise<MembershipResponseDto> {
    return this.membersService.updateRole(orgId, userId, dto.role, org.role);
  }

  @Delete(':userId')
  @UseGuards(RbacGuard)
  @RequirePermissions(PERMISSIONS.MEMBER_REMOVE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove member from organization' })
  @ApiResponse({ status: 204 })
  async remove(
    @Param('orgId') orgId: string,
    @Param('userId') userId: string,
    @CurrentUser() user: CurrentUserPayload,
    @CurrentOrg() org: OrgContext
  ): Promise<void> {
    await this.membersService.remove(orgId, userId, user.userId, org.role);
  }
}
