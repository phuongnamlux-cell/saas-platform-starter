import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUrl } from 'class-validator';

export class CreateCheckoutDto {
  @ApiProperty({ enum: ['basic', 'pro', 'enterprise'] })
  @IsEnum(['basic', 'pro', 'enterprise'])
  plan: 'basic' | 'pro' | 'enterprise';

  @ApiPropertyOptional({ enum: ['month', 'year'], default: 'month' })
  @IsOptional()
  @IsEnum(['month', 'year'])
  interval?: 'month' | 'year';

  @ApiPropertyOptional({ description: 'URL to redirect after successful checkout' })
  @IsOptional()
  @IsUrl()
  successUrl?: string;

  @ApiPropertyOptional({ description: 'URL to redirect if checkout is cancelled' })
  @IsOptional()
  @IsUrl()
  cancelUrl?: string;
}

export class CreatePortalDto {
  @ApiPropertyOptional({ description: 'URL to return to after portal session' })
  @IsOptional()
  @IsUrl()
  returnUrl?: string;
}

export class CheckoutSessionResponseDto {
  @ApiProperty()
  url: string;

  @ApiProperty()
  sessionId: string;
}

export class PortalSessionResponseDto {
  @ApiProperty()
  url: string;
}

export class SubscriptionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  orgId: string;

  @ApiProperty({ enum: ['free', 'basic', 'pro', 'enterprise'] })
  plan: string;

  @ApiProperty({ enum: ['active', 'canceled', 'past_due', 'trialing', 'incomplete'] })
  status: string;

  @ApiProperty()
  currentPeriodStart: string;

  @ApiProperty()
  currentPeriodEnd: string;

  @ApiProperty()
  cancelAtPeriodEnd: boolean;

  @ApiProperty()
  createdAt: string;
}

export class UsageResponseDto {
  @ApiProperty({ enum: ['members', 'storage', 'api_calls'] })
  metric: string;

  @ApiProperty()
  current: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  percentage: number;
}
