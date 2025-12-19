import { Injectable, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaClient, OutboxStatus } from '@prisma/client';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { createLogger } from '@saas/logger';
import { QUEUES } from '@saas/shared';

const logger = createLogger({ name: 'outbox-processor' });

@Injectable()
export class OutboxProcessor implements OnModuleInit {
  constructor(
    private prisma: PrismaClient,
    @InjectQueue(QUEUES.WEBHOOK_DELIVERY) private webhookQueue: Queue
  ) {}

  onModuleInit() {
    logger.info('Outbox processor initialized');
  }

  /**
   * Process outbox events every 10 seconds
   */
  @Cron(CronExpression.EVERY_10_SECONDS)
  async processOutbox() {
    const events = await this.prisma.outboxEvent.findMany({
      where: {
        status: OutboxStatus.PENDING,
        OR: [
          { nextRetryAt: null },
          { nextRetryAt: { lte: new Date() } },
        ],
      },
      take: 100,
      orderBy: { createdAt: 'asc' },
    });

    if (events.length === 0) return;

    logger.info({ count: events.length }, 'Processing outbox events');

    for (const event of events) {
      try {
        // Mark as processing
        await this.prisma.outboxEvent.update({
          where: { id: event.id },
          data: { status: OutboxStatus.PROCESSING },
        });

        // Route to appropriate queue based on topic
        await this.routeEvent(event);

        // Mark as completed
        await this.prisma.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: OutboxStatus.COMPLETED,
            processedAt: new Date(),
          },
        });
      } catch (error) {
        logger.error(
          { eventId: event.id, error: (error as Error).message },
          'Failed to process outbox event'
        );

        const nextRetry = this.calculateNextRetry(event.retries);

        await this.prisma.outboxEvent.update({
          where: { id: event.id },
          data: {
            status: event.retries >= 5 ? OutboxStatus.FAILED : OutboxStatus.PENDING,
            retries: event.retries + 1,
            nextRetryAt: nextRetry,
          },
        });
      }
    }
  }

  private async routeEvent(event: { id: string; topic: string; payload: unknown }) {
    const payload = event.payload as Record<string, unknown>;

    // Route based on topic
    if (event.topic.startsWith('webhook.')) {
      await this.webhookQueue.add('deliver', {
        webhookId: event.id,
        ...payload,
      });
    }
    // Add more routing as needed
  }

  private calculateNextRetry(retries: number): Date {
    // Exponential backoff: 1min, 2min, 4min, 8min, 16min
    const delayMs = Math.min(60000 * Math.pow(2, retries), 16 * 60000);
    return new Date(Date.now() + delayMs);
  }
}
