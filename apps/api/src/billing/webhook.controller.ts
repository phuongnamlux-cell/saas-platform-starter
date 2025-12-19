import {
  Controller,
  Post,
  Req,
  Res,
  Headers,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiExcludeEndpoint } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { BillingService } from './billing.service.js';
import { StripeService } from './stripe.service.js';
import { Public } from '../common/index.js';

@ApiTags('Billing')
@Controller('billing')
export class WebhookController {
  constructor(
    private billingService: BillingService,
    private stripeService: StripeService
  ) {}

  @Post('webhook')
  @Public()
  @ApiExcludeEndpoint()
  @ApiOperation({ summary: 'Stripe webhook endpoint' })
  async handleWebhook(
    @Req() req: Request,
    @Res() res: Response,
    @Headers('stripe-signature') signature: string
  ) {
    if (!this.stripeService.isConfigured) {
      return res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        error: 'Stripe is not configured',
      });
    }

    let event;

    try {
      // Get raw body for signature verification
      const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
      if (!rawBody) {
        return res.status(HttpStatus.BAD_REQUEST).json({
          error: 'Missing raw body for webhook verification',
        });
      }

      event = this.stripeService.constructWebhookEvent(rawBody, signature);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return res.status(HttpStatus.BAD_REQUEST).json({
        error: 'Webhook signature verification failed',
      });
    }

    try {
      await this.billingService.handleWebhookEvent(event);
      return res.status(HttpStatus.OK).json({ received: true });
    } catch (err) {
      console.error('Webhook handler error:', err);
      // Return 200 to prevent Stripe from retrying
      // Log the error for investigation
      return res.status(HttpStatus.OK).json({
        received: true,
        error: 'Handler error logged',
      });
    }
  }
}
