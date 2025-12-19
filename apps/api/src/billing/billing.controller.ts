import {
  Controller,
  Get,
  Post,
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
import { BillingService } from './billing.service.js';
import {
  CreateCheckoutDto,
  CreatePortalDto,
  CheckoutSessionResponseDto,
  PortalSessionResponseDto,
  SubscriptionResponseDto,
  UsageResponseDto,
} from './dto/index.js';
import {
  JwtAuthGuard,
  OrgContextGuard,
  RbacGuard,
  RequirePermissions,
} from '../common/index.js';
import { PERMISSIONS } from '@saas/shared';

@ApiTags('Billing')
@Controller('orgs/:orgId/billing')
@UseGuards(JwtAuthGuard, OrgContextGuard, RbacGuard)
@RequirePermissions(PERMISSIONS.BILLING_MANAGE)
@ApiBearerAuth('bearer-auth')
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Post('checkout')
  @ApiOperation({ summary: 'Create a checkout session for subscription' })
  @ApiResponse({ status: 201, type: CheckoutSessionResponseDto })
  async createCheckout(
    @Param('orgId') orgId: string,
    @Body() dto: CreateCheckoutDto
  ): Promise<CheckoutSessionResponseDto> {
    return this.billingService.createCheckoutSession({
      orgId,
      plan: dto.plan,
      interval: dto.interval || 'month',
      successUrl: dto.successUrl,
      cancelUrl: dto.cancelUrl,
    });
  }

  @Post('portal')
  @ApiOperation({ summary: 'Create a billing portal session' })
  @ApiResponse({ status: 201, type: PortalSessionResponseDto })
  async createPortal(
    @Param('orgId') orgId: string,
    @Body() dto: CreatePortalDto
  ): Promise<PortalSessionResponseDto> {
    return this.billingService.createPortalSession(orgId, dto.returnUrl);
  }

  @Get('subscription')
  @ApiOperation({ summary: 'Get current subscription' })
  @ApiResponse({ status: 200, type: SubscriptionResponseDto })
  async getSubscription(
    @Param('orgId') orgId: string
  ): Promise<SubscriptionResponseDto | null> {
    return this.billingService.getSubscription(orgId);
  }

  @Get('usage')
  @ApiOperation({ summary: 'Get current usage metrics' })
  @ApiResponse({ status: 200, type: [UsageResponseDto] })
  async getUsage(@Param('orgId') orgId: string): Promise<UsageResponseDto[]> {
    return this.billingService.getUsage(orgId);
  }
}
