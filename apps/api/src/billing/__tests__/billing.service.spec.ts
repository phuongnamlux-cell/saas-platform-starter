import { NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BillingService } from '../billing.service.js';
import { StripeService } from '../stripe.service.js';
import { PrismaClient, Plan, SubscriptionStatus } from '@prisma/client';
import Stripe from 'stripe';

describe('BillingService', () => {
  let billingService: BillingService;
  let mockPrisma: jest.Mocked<PrismaClient>;
  let mockStripeService: jest.Mocked<StripeService>;
  let mockConfigService: jest.Mocked<ConfigService>;

  const mockOrg = {
    id: 'org-123',
    name: 'Test Org',
    slug: 'test-org',
    ownerUserId: 'user-123',
    billingCustomer: null,
    owner: { email: 'owner@example.com', name: 'Owner' },
  };

  const mockSubscription = {
    id: 'sub-123',
    orgId: 'org-123',
    stripeSubscriptionId: 'stripe_sub_123',
    stripePriceId: 'price_pro_monthly',
    plan: Plan.PRO,
    status: SubscriptionStatus.ACTIVE,
    currentPeriodStart: new Date('2024-01-01'),
    currentPeriodEnd: new Date('2024-02-01'),
    cancelAtPeriodEnd: false,
    createdAt: new Date('2024-01-01'),
  };

  beforeEach(() => {
    mockPrisma = {
      org: {
        findUnique: jest.fn(),
      },
      billingCustomer: {
        create: jest.fn(),
      },
      subscription: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
        updateMany: jest.fn(),
      },
      membership: {
        count: jest.fn(),
      },
    } as unknown as jest.Mocked<PrismaClient>;

    mockStripeService = {
      client: {
        customers: {
          create: jest.fn(),
          retrieve: jest.fn(),
        },
        checkout: {
          sessions: {
            create: jest.fn(),
          },
        },
        billingPortal: {
          sessions: {
            create: jest.fn(),
          },
        },
      },
    } as unknown as jest.Mocked<StripeService>;

    mockConfigService = {
      get: jest.fn().mockReturnValue('http://localhost:3000'),
    } as unknown as jest.Mocked<ConfigService>;

    billingService = new BillingService(mockPrisma, mockStripeService, mockConfigService);
  });

  describe('getOrCreateCustomer', () => {
    it('should return existing customer ID', async () => {
      const orgWithCustomer = {
        ...mockOrg,
        billingCustomer: { stripeCustomerId: 'cus_existing' },
      };
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(orgWithCustomer);

      const result = await billingService.getOrCreateCustomer('org-123');

      expect(result).toBe('cus_existing');
      expect(mockStripeService.client.customers.create).not.toHaveBeenCalled();
    });

    it('should create new customer if none exists', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(mockOrg);
      mockStripeService.client.customers.create = jest.fn().mockResolvedValue({ id: 'cus_new' });
      mockPrisma.billingCustomer.create = jest.fn().mockResolvedValue({});

      const result = await billingService.getOrCreateCustomer('org-123');

      expect(result).toBe('cus_new');
      expect(mockStripeService.client.customers.create).toHaveBeenCalledWith({
        email: mockOrg.owner.email,
        name: mockOrg.name,
        metadata: { orgId: mockOrg.id },
      });
    });

    it('should throw NotFoundException if org not found', async () => {
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(null);

      await expect(billingService.getOrCreateCustomer('non-existent')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('createCheckoutSession', () => {
    beforeEach(() => {
      const orgWithCustomer = {
        ...mockOrg,
        billingCustomer: { stripeCustomerId: 'cus_123' },
      };
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(orgWithCustomer);
    });

    it('should create checkout session successfully', async () => {
      mockStripeService.client.checkout.sessions.create = jest.fn().mockResolvedValue({
        id: 'session_123',
        url: 'https://checkout.stripe.com/session_123',
      });

      const result = await billingService.createCheckoutSession({
        orgId: 'org-123',
        plan: 'pro',
        interval: 'month',
      });

      expect(result.sessionId).toBe('session_123');
      expect(result.url).toBe('https://checkout.stripe.com/session_123');
    });

    it('should throw BadRequestException for invalid plan', async () => {
      await expect(
        billingService.createCheckoutSession({
          orgId: 'org-123',
          plan: 'invalid' as any,
          interval: 'month',
        })
      ).rejects.toThrow(BadRequestException);
    });

    it('should use custom success/cancel URLs', async () => {
      mockStripeService.client.checkout.sessions.create = jest.fn().mockResolvedValue({
        id: 'session_123',
        url: 'https://checkout.stripe.com/session_123',
      });

      await billingService.createCheckoutSession({
        orgId: 'org-123',
        plan: 'pro',
        interval: 'month',
        successUrl: 'https://custom.com/success',
        cancelUrl: 'https://custom.com/cancel',
      });

      expect(mockStripeService.client.checkout.sessions.create).toHaveBeenCalledWith(
        expect.objectContaining({
          success_url: 'https://custom.com/success',
          cancel_url: 'https://custom.com/cancel',
        })
      );
    });
  });

  describe('createPortalSession', () => {
    it('should create billing portal session', async () => {
      const orgWithCustomer = {
        ...mockOrg,
        billingCustomer: { stripeCustomerId: 'cus_123' },
      };
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(orgWithCustomer);
      mockStripeService.client.billingPortal.sessions.create = jest.fn().mockResolvedValue({
        url: 'https://billing.stripe.com/portal',
      });

      const result = await billingService.createPortalSession('org-123');

      expect(result.url).toBe('https://billing.stripe.com/portal');
    });

    it('should use custom return URL', async () => {
      const orgWithCustomer = {
        ...mockOrg,
        billingCustomer: { stripeCustomerId: 'cus_123' },
      };
      mockPrisma.org.findUnique = jest.fn().mockResolvedValue(orgWithCustomer);
      mockStripeService.client.billingPortal.sessions.create = jest.fn().mockResolvedValue({
        url: 'https://billing.stripe.com/portal',
      });

      await billingService.createPortalSession('org-123', 'https://custom.com/return');

      expect(mockStripeService.client.billingPortal.sessions.create).toHaveBeenCalledWith({
        customer: 'cus_123',
        return_url: 'https://custom.com/return',
      });
    });
  });

  describe('getSubscription', () => {
    it('should return subscription details', async () => {
      mockPrisma.subscription.findUnique = jest.fn().mockResolvedValue(mockSubscription);

      const result = await billingService.getSubscription('org-123');

      expect(result).toEqual({
        id: mockSubscription.id,
        orgId: mockSubscription.orgId,
        plan: 'pro',
        status: 'active',
        currentPeriodStart: mockSubscription.currentPeriodStart.toISOString(),
        currentPeriodEnd: mockSubscription.currentPeriodEnd.toISOString(),
        cancelAtPeriodEnd: false,
        createdAt: mockSubscription.createdAt.toISOString(),
      });
    });

    it('should return null if no subscription exists', async () => {
      mockPrisma.subscription.findUnique = jest.fn().mockResolvedValue(null);

      const result = await billingService.getSubscription('org-123');

      expect(result).toBeNull();
    });
  });

  describe('getUsage', () => {
    it('should return usage metrics for org with subscription', async () => {
      mockPrisma.subscription.findUnique = jest.fn().mockResolvedValue(mockSubscription);
      mockPrisma.membership.count = jest.fn().mockResolvedValue(10);

      const result = await billingService.getUsage('org-123');

      expect(result).toHaveLength(3);
      expect(result).toContainEqual({
        metric: 'members',
        current: 10,
        limit: 50, // PRO plan limit
        percentage: 20,
      });
    });

    it('should use free plan limits if no subscription', async () => {
      mockPrisma.subscription.findUnique = jest.fn().mockResolvedValue(null);
      mockPrisma.membership.count = jest.fn().mockResolvedValue(3);

      const result = await billingService.getUsage('org-123');

      expect(result).toContainEqual({
        metric: 'members',
        current: 3,
        limit: 5, // FREE plan limit
        percentage: 60,
      });
    });
  });

  describe('handleWebhookEvent', () => {
    describe('customer.subscription.updated', () => {
      it('should update subscription in database', async () => {
        const stripeSubscription = {
          id: 'sub_123',
          customer: 'cus_123',
          status: 'active',
          current_period_start: 1704067200, // 2024-01-01
          current_period_end: 1706745600, // 2024-02-01
          cancel_at_period_end: false,
          items: {
            data: [{ price: { id: 'price_pro_monthly' } }],
          },
        } as unknown as Stripe.Subscription;

        mockStripeService.client.customers.retrieve = jest.fn().mockResolvedValue({
          id: 'cus_123',
          metadata: { orgId: 'org-123' },
        });
        mockPrisma.subscription.upsert = jest.fn().mockResolvedValue({});

        await billingService.handleWebhookEvent({
          type: 'customer.subscription.updated',
          data: { object: stripeSubscription },
        } as unknown as Stripe.Event);

        expect(mockPrisma.subscription.upsert).toHaveBeenCalled();
      });
    });

    describe('customer.subscription.deleted', () => {
      it('should mark subscription as canceled', async () => {
        const stripeSubscription = {
          id: 'sub_123',
        } as unknown as Stripe.Subscription;

        mockPrisma.subscription.updateMany = jest.fn().mockResolvedValue({ count: 1 });

        await billingService.handleWebhookEvent({
          type: 'customer.subscription.deleted',
          data: { object: stripeSubscription },
        } as unknown as Stripe.Event);

        expect(mockPrisma.subscription.updateMany).toHaveBeenCalledWith({
          where: { stripeSubscriptionId: 'sub_123' },
          data: { status: SubscriptionStatus.CANCELED },
        });
      });
    });

    describe('invoice.payment_failed', () => {
      it('should mark subscription as past due', async () => {
        const stripeInvoice = {
          subscription: 'sub_123',
        } as unknown as Stripe.Invoice;

        mockPrisma.subscription.updateMany = jest.fn().mockResolvedValue({ count: 1 });

        await billingService.handleWebhookEvent({
          type: 'invoice.payment_failed',
          data: { object: stripeInvoice },
        } as unknown as Stripe.Event);

        expect(mockPrisma.subscription.updateMany).toHaveBeenCalledWith({
          where: { stripeSubscriptionId: 'sub_123' },
          data: { status: SubscriptionStatus.PAST_DUE },
        });
      });
    });
  });
});
