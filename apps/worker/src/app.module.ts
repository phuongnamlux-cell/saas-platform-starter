import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaClient } from '@prisma/client';
import { QUEUES } from '@saas/shared';
import { EmailProcessor } from './processors/email.processor.js';
import { WebhookProcessor } from './processors/webhook.processor.js';
import { OutboxProcessor } from './processors/outbox.processor.js';
import { UsageAggregationProcessor } from './processors/usage-aggregation.processor.js';
import { StripeUsageReportProcessor } from './processors/stripe-usage-report.processor.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379', 10),
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: 100,
        removeOnFail: 1000,
      },
    }),
    BullModule.registerQueue(
      { name: QUEUES.EMAIL },
      { name: QUEUES.WEBHOOK_DELIVERY },
      { name: QUEUES.SYNC },
      { name: QUEUES.REPORTS },
      { name: QUEUES.USAGE_AGGREGATION }
    ),
    ScheduleModule.forRoot(),
  ],
  controllers: [],
  providers: [
    {
      provide: PrismaClient,
      useFactory: () => {
        const prisma = new PrismaClient();
        prisma.$connect();
        return prisma;
      },
    },
    EmailProcessor,
    WebhookProcessor,
    OutboxProcessor,
    UsageAggregationProcessor,
    StripeUsageReportProcessor,
  ],
})
export class AppModule {}
