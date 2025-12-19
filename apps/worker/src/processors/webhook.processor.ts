import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { createHmac } from 'crypto';
import { createLogger } from '@saas/logger';
import { QUEUES } from '@saas/shared';

const logger = createLogger({ name: 'webhook-processor' });

export interface WebhookDeliveryJob {
  webhookId: string;
  url: string;
  secret: string;
  payload: Record<string, unknown>;
  eventType: string;
  idempotencyKey: string;
}

@Processor(QUEUES.WEBHOOK_DELIVERY)
export class WebhookProcessor extends WorkerHost {
  async process(job: Job<WebhookDeliveryJob>): Promise<void> {
    const { url, secret, payload, eventType, idempotencyKey } = job.data;

    logger.info({ jobId: job.id, eventType, url }, 'Processing webhook delivery');

    // Create signed payload
    const timestamp = Math.floor(Date.now() / 1000);
    const payloadString = JSON.stringify(payload);
    const signaturePayload = `${timestamp}.${payloadString}`;
    const signature = createHmac('sha256', secret)
      .update(signaturePayload)
      .digest('hex');

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': `t=${timestamp},v1=${signature}`,
          'X-Webhook-Event': eventType,
          'X-Idempotency-Key': idempotencyKey,
        },
        body: payloadString,
        signal: AbortSignal.timeout(30000), // 30s timeout
      });

      if (!response.ok) {
        throw new Error(`Webhook delivery failed: ${response.status} ${response.statusText}`);
      }

      logger.info({ jobId: job.id, status: response.status }, 'Webhook delivered successfully');
    } catch (error) {
      logger.error(
        { jobId: job.id, error: (error as Error).message },
        'Webhook delivery failed'
      );
      throw error; // Let BullMQ retry
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    logger.info({ jobId: job.id }, 'Webhook delivery completed');
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    logger.error(
      { jobId: job.id, attempts: job.attemptsMade, error: error.message },
      'Webhook delivery failed'
    );

    // If max retries reached, move to DLQ logic (handled by BullMQ removeOnFail)
    if (job.attemptsMade >= (job.opts.attempts || 3)) {
      logger.warn({ jobId: job.id }, 'Webhook moved to DLQ after max retries');
    }
  }
}
