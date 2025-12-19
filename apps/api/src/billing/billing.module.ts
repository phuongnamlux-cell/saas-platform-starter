import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller.js';
import { BillingService } from './billing.service.js';
import { StripeService } from './stripe.service.js';
import { WebhookController } from './webhook.controller.js';

@Module({
  controllers: [BillingController, WebhookController],
  providers: [BillingService, StripeService],
  exports: [BillingService, StripeService],
})
export class BillingModule {}
