import { Module, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Sentry from '@sentry/node';
import { getSentryConfig, shouldInitSentry } from '@saas/shared';

@Module({})
export class SentryModule implements OnModuleInit {
  constructor(private configService: ConfigService) {}

  onModuleInit() {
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

      // NestJS specific integrations
      integrations: [
        Sentry.httpIntegration(),
      ],

      // Filter out health check requests
      beforeSend(event, hint) {
        const request = event.request;
        if (request?.url?.includes('/health') || request?.url?.includes('/ready')) {
          return null;
        }
        return event;
      },
    });

    console.log('Sentry initialized for API');
  }
}

// Export Sentry for use in other parts of the app
export { Sentry };
