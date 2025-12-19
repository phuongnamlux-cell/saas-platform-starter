/**
 * Sentry configuration utilities
 *
 * Setup instructions:
 * 1. Create a Sentry project at https://sentry.io
 * 2. Get your DSN from Project Settings > Client Keys
 * 3. Set SENTRY_DSN environment variable
 *
 * Each app (web, api, worker) should initialize Sentry independently
 * using their respective SDKs.
 */

export interface SentryConfig {
  dsn: string | undefined;
  environment: string;
  release?: string;
  tracesSampleRate: number;
  debug: boolean;
}

export function getSentryConfig(): SentryConfig {
  const environment = process.env.NODE_ENV || 'development';
  const isProd = environment === 'production';

  return {
    dsn: process.env.SENTRY_DSN,
    environment,
    release: process.env.SENTRY_RELEASE || process.env.npm_package_version,
    tracesSampleRate: isProd ? 0.1 : 1.0, // 10% sampling in prod
    debug: !isProd,
  };
}

export function shouldInitSentry(): boolean {
  return !!process.env.SENTRY_DSN;
}
