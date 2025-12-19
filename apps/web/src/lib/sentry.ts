/**
 * Sentry client-side initialization for Next.js
 *
 * This file should be imported in app layout or _app.tsx
 * to initialize Sentry on the client side.
 *
 * For full integration, add @sentry/nextjs package and configure
 * sentry.client.config.ts and sentry.server.config.ts files.
 */

import * as Sentry from '@sentry/nextjs';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

export function initSentry() {
  if (!SENTRY_DSN) {
    console.log('Sentry DSN not configured, skipping initialization');
    return;
  }

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: process.env.NODE_ENV,
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE,

    // Adjust this value in production
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

    // Replay configuration (optional)
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,

    debug: process.env.NODE_ENV !== 'production',

    integrations: [
      Sentry.replayIntegration(),
    ],

    // Filter out certain errors
    beforeSend(event) {
      // Don't send errors from localhost in development
      if (process.env.NODE_ENV === 'development') {
        return null;
      }
      return event;
    },
  });

  console.log('Sentry initialized for Web');
}

// Error boundary component helper
export function captureError(error: Error, context?: Record<string, unknown>) {
  if (!SENTRY_DSN) return;

  Sentry.withScope((scope) => {
    if (context) {
      Object.entries(context).forEach(([key, value]) => {
        scope.setExtra(key, value);
      });
    }
    Sentry.captureException(error);
  });
}

// Set user context for Sentry
export function setUser(user: { id: string; email: string; name?: string } | null) {
  if (!SENTRY_DSN) return;

  if (user) {
    Sentry.setUser({
      id: user.id,
      email: user.email,
      username: user.name,
    });
  } else {
    Sentry.setUser(null);
  }
}

// Add breadcrumb for tracking user actions
export function addBreadcrumb(
  message: string,
  category: string,
  data?: Record<string, unknown>
) {
  if (!SENTRY_DSN) return;

  Sentry.addBreadcrumb({
    message,
    category,
    data,
    level: 'info',
  });
}
