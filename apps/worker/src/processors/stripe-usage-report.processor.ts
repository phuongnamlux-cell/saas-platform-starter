import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Job } from 'bullmq';
import { PrismaClient, AggregatePeriod, UsageMetric } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { QUEUES } from '@saas/shared';

interface StripeUsageReportJobData {
  orgId?: string; // If not provided, report for all orgs
  periodKey?: string; // e.g., "2024-01" for monthly
}

// Map usage metrics to Stripe meter names
const METRIC_TO_STRIPE_METER: Record<UsageMetric, string | null> = {
  API_CALLS: 'api_calls',
  STORAGE_MB: 'storage_mb',
  FILE_UPLOADS: null, // Not metered
  EMAILS_SENT: null, // Not metered
  WEBHOOK_CALLS: null, // Not metered
};

@Processor(QUEUES.USAGE_AGGREGATION)
export class StripeUsageReportProcessor extends WorkerHost {
  private readonly logger = new Logger(StripeUsageReportProcessor.name);
  private stripe: Stripe | null = null;

  constructor(
    private prisma: PrismaClient,
    private configService: ConfigService
  ) {
    super();
    this.initStripe();
  }

  private initStripe(): void {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (secretKey) {
      this.stripe = new Stripe(secretKey, {
        apiVersion: '2023-10-16',
      });
    } else {
      this.logger.warn('STRIPE_SECRET_KEY not configured - metered billing disabled');
    }
  }

  async process(job: Job<StripeUsageReportJobData>): Promise<void> {
    if (job.name !== 'stripe-usage-report') {
      return; // Not for us
    }

    const { orgId, periodKey } = job.data;

    this.logger.log(`Processing Stripe usage report job for org: ${orgId || 'all'}`);

    try {
      await this.reportUsageToStripe(orgId, periodKey);
      this.logger.log('Stripe usage report completed successfully');
    } catch (error) {
      this.logger.error(`Failed to report usage to Stripe: ${error}`);
      throw error;
    }
  }

  /**
   * Report aggregated usage to Stripe for metered billing
   */
  private async reportUsageToStripe(orgId?: string, periodKey?: string): Promise<void> {
    if (!this.stripe) {
      this.logger.warn('Stripe not configured, skipping usage report');
      return;
    }

    // Get the period key (default to previous month)
    const targetPeriodKey = periodKey || this.getPreviousMonthKey();

    this.logger.log(`Reporting usage for period: ${targetPeriodKey}`);

    // Build query filter
    const whereClause: {
      period: AggregatePeriod;
      periodKey: string;
      orgId?: string;
    } = {
      period: AggregatePeriod.MONTHLY,
      periodKey: targetPeriodKey,
    };

    if (orgId) {
      whereClause.orgId = orgId;
    }

    // Get monthly aggregates
    const aggregates = await this.prisma.usageAggregate.findMany({
      where: whereClause,
    });

    // Group by org
    const orgAggregates = new Map<string, Map<UsageMetric, number>>();
    for (const aggregate of aggregates) {
      if (!orgAggregates.has(aggregate.orgId)) {
        orgAggregates.set(aggregate.orgId, new Map());
      }
      orgAggregates.get(aggregate.orgId)!.set(aggregate.metric, aggregate.total);
    }

    // Report to Stripe for each org
    for (const [currentOrgId, metrics] of orgAggregates) {
      await this.reportOrgUsageToStripe(currentOrgId, metrics, targetPeriodKey);
    }
  }

  private async reportOrgUsageToStripe(
    orgId: string,
    metrics: Map<UsageMetric, number>,
    periodKey: string
  ): Promise<void> {
    // Get subscription for this org
    const subscription = await this.prisma.subscription.findUnique({
      where: { orgId },
    });

    if (!subscription?.stripeSubscriptionId) {
      this.logger.debug(`Org ${orgId} has no Stripe subscription, skipping`);
      return;
    }

    // Get subscription items from Stripe
    const items = await this.stripe!.subscriptionItems.list({
      subscription: subscription.stripeSubscriptionId,
    });

    // Map price IDs to subscription items
    const subscriptionItems = new Map<string, Stripe.SubscriptionItem>();
    for (const item of items.data) {
      // Assuming price metadata contains the meter name
      const meterName = item.price.metadata?.meter_name;
      if (meterName) {
        subscriptionItems.set(meterName, item);
      }
    }

    // Report usage for each metric
    for (const [metric, total] of metrics) {
      const stripeMeter = METRIC_TO_STRIPE_METER[metric];
      if (!stripeMeter) continue;

      const subscriptionItem = subscriptionItems.get(stripeMeter);
      if (!subscriptionItem) {
        this.logger.debug(`No subscription item found for meter: ${stripeMeter}`);
        continue;
      }

      try {
        // Report usage using 'set' to avoid double-counting
        await this.stripe!.subscriptionItems.createUsageRecord(subscriptionItem.id, {
          quantity: total,
          timestamp: this.getPeriodEndTimestamp(periodKey),
          action: 'set',
        });

        this.logger.log(`Reported ${total} ${metric} for org ${orgId}`);
      } catch (error) {
        this.logger.error(`Failed to report ${metric} for org ${orgId}: ${error}`);
        // Continue with other metrics
      }
    }
  }

  /**
   * Scheduled job to report monthly usage to Stripe
   * Runs on the 2nd of each month at 3 AM (after monthly aggregation)
   */
  @Cron('0 3 2 * *') // 3 AM on the 2nd of every month
  async scheduledStripeUsageReport(): Promise<void> {
    this.logger.log('Running scheduled Stripe usage report');
    await this.reportUsageToStripe();
  }

  private getPreviousMonthKey(): string {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    return `${year}-${String(month).padStart(2, '0')}`;
  }

  private getPeriodEndTimestamp(periodKey: string): number {
    const [year, month] = periodKey.split('-').map(Number);
    // Last day of the month, end of day
    const endOfMonth = new Date(year, month, 0, 23, 59, 59);
    return Math.floor(endOfMonth.getTime() / 1000);
  }
}
