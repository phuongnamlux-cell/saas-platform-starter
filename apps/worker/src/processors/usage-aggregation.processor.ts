import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Job } from 'bullmq';
import { PrismaClient, UsageMetric, AggregatePeriod } from '@prisma/client';
import { QUEUES } from '@saas/shared';

interface AggregationJobData {
  type: 'daily' | 'monthly';
  date?: string; // ISO date string, defaults to yesterday for daily, last month for monthly
}

@Processor(QUEUES.USAGE_AGGREGATION)
export class UsageAggregationProcessor extends WorkerHost {
  private readonly logger = new Logger(UsageAggregationProcessor.name);

  constructor(private prisma: PrismaClient) {
    super();
  }

  async process(job: Job<AggregationJobData>): Promise<void> {
    const { type, date } = job.data;

    this.logger.log(`Processing ${type} usage aggregation job`);

    try {
      if (type === 'daily') {
        await this.aggregateDaily(date);
      } else if (type === 'monthly') {
        await this.aggregateMonthly(date);
      }

      this.logger.log(`${type} usage aggregation completed successfully`);
    } catch (error) {
      this.logger.error(`Failed to process ${type} aggregation: ${error}`);
      throw error;
    }
  }

  /**
   * Aggregate daily usage records for all orgs
   */
  private async aggregateDaily(dateStr?: string): Promise<void> {
    // Default to yesterday
    const targetDate = dateStr ? new Date(dateStr) : this.getYesterday();
    const periodKey = this.formatDate(targetDate);
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    this.logger.log(`Aggregating daily usage for ${periodKey}`);

    // Get all unique org/metric combinations for the day
    const usageGroups = await this.prisma.usageRecord.groupBy({
      by: ['orgId', 'metric'],
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      _sum: {
        quantity: true,
      },
    });

    // Upsert aggregates
    for (const group of usageGroups) {
      await this.prisma.usageAggregate.upsert({
        where: {
          orgId_metric_period_periodKey: {
            orgId: group.orgId,
            metric: group.metric,
            period: AggregatePeriod.DAILY,
            periodKey,
          },
        },
        create: {
          orgId: group.orgId,
          metric: group.metric,
          period: AggregatePeriod.DAILY,
          periodKey,
          total: group._sum.quantity || 0,
        },
        update: {
          total: group._sum.quantity || 0,
        },
      });
    }

    this.logger.log(`Daily aggregation complete: ${usageGroups.length} records processed`);
  }

  /**
   * Aggregate monthly usage from daily aggregates
   */
  private async aggregateMonthly(dateStr?: string): Promise<void> {
    // Default to last month
    const targetDate = dateStr ? new Date(dateStr) : this.getLastMonth();
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();
    const periodKey = `${year}-${String(month + 1).padStart(2, '0')}`;

    // Get date range for the month
    const startOfMonth = new Date(year, month, 1);
    const endOfMonth = new Date(year, month + 1, 0);
    const startPeriodKey = this.formatDate(startOfMonth);
    const endPeriodKey = this.formatDate(endOfMonth);

    this.logger.log(`Aggregating monthly usage for ${periodKey}`);

    // Sum up daily aggregates for the month
    const dailyAggregates = await this.prisma.usageAggregate.groupBy({
      by: ['orgId', 'metric'],
      where: {
        period: AggregatePeriod.DAILY,
        periodKey: {
          gte: startPeriodKey,
          lte: endPeriodKey,
        },
      },
      _sum: {
        total: true,
      },
    });

    // Upsert monthly aggregates
    for (const aggregate of dailyAggregates) {
      await this.prisma.usageAggregate.upsert({
        where: {
          orgId_metric_period_periodKey: {
            orgId: aggregate.orgId,
            metric: aggregate.metric,
            period: AggregatePeriod.MONTHLY,
            periodKey,
          },
        },
        create: {
          orgId: aggregate.orgId,
          metric: aggregate.metric,
          period: AggregatePeriod.MONTHLY,
          periodKey,
          total: aggregate._sum.total || 0,
        },
        update: {
          total: aggregate._sum.total || 0,
        },
      });
    }

    this.logger.log(`Monthly aggregation complete: ${dailyAggregates.length} records processed`);
  }

  /**
   * Scheduled job to run daily aggregation at 1 AM
   */
  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async scheduledDailyAggregation(): Promise<void> {
    this.logger.log('Running scheduled daily aggregation');
    await this.aggregateDaily();
  }

  /**
   * Scheduled job to run monthly aggregation on the 1st of each month at 2 AM
   */
  @Cron('0 2 1 * *') // 2 AM on the 1st of every month
  async scheduledMonthlyAggregation(): Promise<void> {
    this.logger.log('Running scheduled monthly aggregation');
    await this.aggregateMonthly();
  }

  private getYesterday(): Date {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday;
  }

  private getLastMonth(): Date {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    return lastMonth;
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
