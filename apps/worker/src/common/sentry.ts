import * as Sentry from '@sentry/node';
import { getSentryConfig, shouldInitSentry } from '@saas/shared';

export function initSentry() {
  if (!shouldInitSentry()) {
    console.log('Sentry DSN not configured, skipping initialization');
    return;
  }

  const config = getSentryConfig();

  Sentry.init({
    dsn: config.dsn,
    environment: config.environment,
    release: config.release,
    tracesSampleRate: config.tracesSampleRate,
    debug: config.debug,
  });

  console.log('Sentry initialized for Worker');
}

// Capture job errors with context
export function captureJobError(
  error: Error,
  jobId: string,
  jobName: string,
  queueName: string,
  data?: Record<string, unknown>
) {
  if (!shouldInitSentry()) return;

  Sentry.withScope((scope) => {
    scope.setTag('job.id', jobId);
    scope.setTag('job.name', jobName);
    scope.setTag('queue.name', queueName);
    scope.setExtra('job.data', data);
    Sentry.captureException(error);
  });
}

// Export Sentry for direct usage if needed
export { Sentry };
