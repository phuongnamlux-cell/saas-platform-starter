import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient, Plan, SubscriptionStatus } from '@prisma/client';
import { StripeService } from './stripe.service.js';
import Stripe from 'stripe';

export interface CreateCheckoutInput {
  orgId: string;
  plan: 'basic' | 'pro' | 'enterprise';
  interval: 'month' | 'year';
  successUrl?: string;
  cancelUrl?: string;
}

@Injectable()
export class BillingService {
  // Price IDs should be configured in environment or fetched from Stripe
  private readonly priceIds: Record<string, Record<string, string>> = {
    basic: {
      month: 'price_basic_monthly',
      year: 'price_basic_yearly',
    },
    pro: {
      month: 'price_pro_monthly',
      year: 'price_pro_yearly',
    },
    enterprise: {
      month: 'price_enterprise_monthly',
      year: 'price_enterprise_yearly',
    },
  };

  constructor(
    private prisma: PrismaClient,
    private stripeService: StripeService,
    private configService: ConfigService
  ) {}

  /**
   * Get or create Stripe customer for org
   */
  async getOrCreateCustomer(orgId: string): Promise<string> {
    const org = await this.prisma.org.findUnique({
      where: { id: orgId },
      include: {
        billingCustomer: true,
        owner: { select: { email: true, name: true } },
      },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    // Return existing customer
    if (org.billingCustomer) {
      return org.billingCustomer.stripeCustomerId;
    }

    // Create new customer in Stripe
    const customer = await this.stripeService.client.customers.create({
      email: org.owner.email,
      name: org.name,
      metadata: {
        orgId: org.id,
      },
    });

    // Save customer ID
    await this.prisma.billingCustomer.create({
      data: {
        orgId: org.id,
        stripeCustomerId: customer.id,
      },
    });

    return customer.id;
  }

  /**
   * Create checkout session for subscription
   */
  async createCheckoutSession(input: CreateCheckoutInput) {
    const priceId = this.priceIds[input.plan]?.[input.interval];
    if (!priceId) {
      throw new BadRequestException('Invalid plan or interval');
    }

    const customerId = await this.getOrCreateCustomer(input.orgId);
    const webUrl = this.configService.get<string>('WEB_URL') || 'http://localhost:3000';

    const session = await this.stripeService.client.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: input.successUrl || `${webUrl}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: input.cancelUrl || `${webUrl}/billing/cancel`,
      metadata: {
        orgId: input.orgId,
        plan: input.plan,
      },
    });

    return {
      url: session.url!,
      sessionId: session.id,
    };
  }

  /**
   * Create billing portal session
   */
  async createPortalSession(orgId: string, returnUrl?: string) {
    const customerId = await this.getOrCreateCustomer(orgId);
    const webUrl = this.configService.get<string>('WEB_URL') || 'http://localhost:3000';

    const session = await this.stripeService.client.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl || `${webUrl}/settings/billing`,
    });

    return {
      url: session.url,
    };
  }

  /**
   * Get subscription for org
   */
  async getSubscription(orgId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { orgId },
    });

    if (!subscription) {
      return null;
    }

    return {
      id: subscription.id,
      orgId: subscription.orgId,
      plan: subscription.plan.toLowerCase(),
      status: subscription.status.toLowerCase(),
      currentPeriodStart: subscription.currentPeriodStart.toISOString(),
      currentPeriodEnd: subscription.currentPeriodEnd.toISOString(),
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      createdAt: subscription.createdAt.toISOString(),
    };
  }

  /**
   * Get usage for org
   */
  async getUsage(orgId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { orgId },
    });

    const plan = subscription?.plan || Plan.FREE;
    const limits = this.getPlanLimits(plan);

    // Count current usage
    const memberCount = await this.prisma.membership.count({
      where: { orgId, status: 'ACTIVE' },
    });

    // TODO: Add storage and API call tracking
    return [
      {
        metric: 'members',
        current: memberCount,
        limit: limits.members,
        percentage: Math.round((memberCount / limits.members) * 100),
      },
      {
        metric: 'storage',
        current: 0,
        limit: limits.storage,
        percentage: 0,
      },
      {
        metric: 'api_calls',
        current: 0,
        limit: limits.apiCalls,
        percentage: 0,
      },
    ];
  }

  /**
   * Handle Stripe webhook events
   */
  async handleWebhookEvent(event: Stripe.Event) {
    switch (event.type) {
      case 'checkout.session.completed':
        await this.handleCheckoutComplete(event.data.object as Stripe.Checkout.Session);
        break;

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await this.handleSubscriptionUpdate(event.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.deleted':
        await this.handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;

      case 'invoice.payment_failed':
        await this.handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;
    }
  }

  private async handleCheckoutComplete(session: Stripe.Checkout.Session) {
    const orgId = session.metadata?.orgId;
    if (!orgId || !session.subscription) return;

    // Subscription will be handled by subscription.created event
  }

  private async handleSubscriptionUpdate(subscription: Stripe.Subscription) {
    const customer = await this.stripeService.client.customers.retrieve(
      subscription.customer as string
    );

    if (!customer || customer.deleted) return;

    const orgId = (customer as Stripe.Customer).metadata?.orgId;
    if (!orgId) return;

    const plan = this.getPlanFromPriceId(subscription.items.data[0]?.price.id);
    const status = this.mapSubscriptionStatus(subscription.status);

    await this.prisma.subscription.upsert({
      where: { orgId },
      create: {
        orgId,
        stripeSubscriptionId: subscription.id,
        stripePriceId: subscription.items.data[0]?.price.id || '',
        plan,
        status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
      update: {
        stripePriceId: subscription.items.data[0]?.price.id || '',
        plan,
        status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
    });
  }

  private async handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    await this.prisma.subscription.updateMany({
      where: { stripeSubscriptionId: subscription.id },
      data: { status: SubscriptionStatus.CANCELED },
    });
  }

  private async handlePaymentFailed(invoice: Stripe.Invoice) {
    if (!invoice.subscription) return;

    await this.prisma.subscription.updateMany({
      where: { stripeSubscriptionId: invoice.subscription as string },
      data: { status: SubscriptionStatus.PAST_DUE },
    });
  }

  private getPlanFromPriceId(priceId: string): Plan {
    for (const [plan, prices] of Object.entries(this.priceIds)) {
      if (Object.values(prices).includes(priceId)) {
        return plan.toUpperCase() as Plan;
      }
    }
    return Plan.FREE;
  }

  private mapSubscriptionStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
    const mapping: Record<string, SubscriptionStatus> = {
      active: SubscriptionStatus.ACTIVE,
      canceled: SubscriptionStatus.CANCELED,
      past_due: SubscriptionStatus.PAST_DUE,
      trialing: SubscriptionStatus.TRIALING,
      incomplete: SubscriptionStatus.INCOMPLETE,
      incomplete_expired: SubscriptionStatus.CANCELED,
      unpaid: SubscriptionStatus.PAST_DUE,
      paused: SubscriptionStatus.CANCELED,
    };
    return mapping[status] || SubscriptionStatus.INCOMPLETE;
  }

  private getPlanLimits(plan: Plan) {
    const limits: Record<Plan, { members: number; storage: number; apiCalls: number }> = {
      FREE: { members: 5, storage: 1, apiCalls: 1000 },
      BASIC: { members: 10, storage: 10, apiCalls: 10000 },
      PRO: { members: 50, storage: 100, apiCalls: 100000 },
      ENTERPRISE: { members: 1000, storage: 1000, apiCalls: 1000000 },
    };
    return limits[plan];
  }
}
