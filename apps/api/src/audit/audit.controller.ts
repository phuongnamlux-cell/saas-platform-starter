import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuditService } from './audit.service.js';
import { AuditLogQueryDto, AuditLogListResponseDto } from './dto/index.js';
import {
  JwtAuthGuard,
  OrgContextGuard,
  RbacGuard,
  RequirePermissions,
} from '../common/index.js';
import { PERMISSIONS } from '@saas/shared';

@ApiTags('Audit')
@Controller('orgs/:orgId/audit')
@UseGuards(JwtAuthGuard, OrgContextGuard, RbacGuard)
@RequirePermissions(PERMISSIONS.AUDIT_READ)
@ApiBearerAuth('bearer-auth')
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'Query audit logs for an organization' })
  @ApiResponse({ status: 200, type: AuditLogListResponseDto })
  async query(
    @Param('orgId') orgId: string,
    @Query() query: AuditLogQueryDto
  ): Promise<AuditLogListResponseDto> {
    return this.auditService.query({
      orgId,
      actorUserId: query.actorUserId,
      action: query.action,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      limit: query.limit,
      offset: query.offset,
    });
  }
}
