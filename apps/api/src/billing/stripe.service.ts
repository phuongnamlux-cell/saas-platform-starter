import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService implements OnModuleInit {
  private stripe: Stripe;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!secretKey) {
      console.warn('STRIPE_SECRET_KEY not configured - billing features disabled');
      return;
    }

    this.stripe = new Stripe(secretKey, {
      apiVersion: '2023-10-16',
    });
  }

  get client(): Stripe {
    if (!this.stripe) {
      throw new Error('Stripe is not configured');
    }
    return this.stripe;
  }

  get isConfigured(): boolean {
    return !!this.stripe;
  }

  /**
   * Verify webhook signature
   */
  constructWebhookEvent(payload: Buffer, signature: string): Stripe.Event {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET not configured');
    }

    return this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  }

  /**
   * Report metered usage to Stripe
   * For metered billing subscriptions
   */
  async reportUsage(
    subscriptionItemId: string,
    quantity: number,
    timestamp?: number,
    action: 'increment' | 'set' = 'increment'
  ): Promise<Stripe.UsageRecord> {
    if (!this.stripe) {
      throw new Error('Stripe is not configured');
    }

    return this.stripe.subscriptionItems.createUsageRecord(subscriptionItemId, {
      quantity,
      timestamp: timestamp || Math.floor(Date.now() / 1000),
      action,
    });
  }

  /**
   * Get subscription items for metered billing
   */
  async getSubscriptionItems(subscriptionId: string): Promise<Stripe.SubscriptionItem[]> {
    if (!this.stripe) {
      throw new Error('Stripe is not configured');
    }

    const items = await this.stripe.subscriptionItems.list({
      subscription: subscriptionId,
    });

    return items.data;
  }

  /**
   * Get usage summary for a subscription item
   */
  async getUsageSummary(
    subscriptionItemId: string,
    startTime?: number,
    endTime?: number
  ): Promise<Stripe.UsageRecordSummary[]> {
    if (!this.stripe) {
      throw new Error('Stripe is not configured');
    }

    const summaries = await this.stripe.subscriptionItems.listUsageRecordSummaries(
      subscriptionItemId,
      {
        limit: 10,
      }
    );

    return summaries.data;
  }
}
