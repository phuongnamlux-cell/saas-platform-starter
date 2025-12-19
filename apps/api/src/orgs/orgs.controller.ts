import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { OrgsService } from './orgs.service.js';
import {
  CreateOrgDto,
  UpdateOrgDto,
  OrgResponseDto,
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

@ApiTags('Orgs')
@Controller('orgs')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('bearer-auth')
export class OrgsController {
  constructor(private orgsService: OrgsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new organization' })
  @ApiResponse({ status: 201, type: OrgResponseDto })
  async create(
    @Body() dto: CreateOrgDto,
    @CurrentUser() user: CurrentUserPayload
  ): Promise<OrgResponseDto> {
    return this.orgsService.create(user.userId, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get organizations the current user belongs to' })
  @ApiResponse({ status: 200, type: [OrgResponseDto] })
  async findUserOrgs(@CurrentUser() user: CurrentUserPayload): Promise<OrgResponseDto[]> {
    return this.orgsService.findUserOrgs(user.userId);
  }

  @Get(':orgId')
  @UseGuards(OrgContextGuard)
  @ApiOperation({ summary: 'Get organization by ID' })
  @ApiResponse({ status: 200, type: OrgResponseDto })
  async findOne(@Param('orgId') orgId: string): Promise<OrgResponseDto> {
    return this.orgsService.findById(orgId);
  }

  @Patch(':orgId')
  @UseGuards(OrgContextGuard, RbacGuard)
  @RequirePermissions(PERMISSIONS.ORG_WRITE)
  @ApiOperation({ summary: 'Update organization' })
  @ApiResponse({ status: 200, type: OrgResponseDto })
  async update(
    @Param('orgId') orgId: string,
    @Body() dto: UpdateOrgDto
  ): Promise<OrgResponseDto> {
    return this.orgsService.update(orgId, dto);
  }

  @Delete(':orgId')
  @UseGuards(OrgContextGuard)
  @ApiOperation({ summary: 'Delete organization (owner only)' })
  @ApiResponse({ status: 204 })
  async delete(
    @Param('orgId') orgId: string,
    @CurrentUser() user: CurrentUserPayload
  ): Promise<void> {
    await this.orgsService.delete(orgId, user.userId);
  }
}
