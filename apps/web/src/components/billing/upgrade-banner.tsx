'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { useUsage } from '@/providers/usage-provider';

interface UpgradeBannerProps {
  metric?: string;
  threshold?: number;
  showAlways?: boolean;
  className?: string;
}

const metricLabels: Record<string, string> = {
  members: 'team members',
  storage: 'storage',
  api_calls: 'API calls',
};

export function UpgradeBanner({
  metric,
  threshold = 80,
  showAlways = false,
  className = '',
}: UpgradeBannerProps) {
  const router = useRouter();
  const { usage, isNearLimit, isAtLimit, isLoading } = useUsage();

  if (isLoading) return null;

  // Check if any metric is near limit
  const nearLimitMetrics = metric
    ? isNearLimit(metric, threshold)
      ? [metric]
      : []
    : usage.filter((u) => u.percentage >= threshold).map((u) => u.metric);

  const atLimitMetrics = metric
    ? isAtLimit(metric)
      ? [metric]
      : []
    : usage.filter((u) => u.current >= u.limit).map((u) => u.metric);

  if (!showAlways && nearLimitMetrics.length === 0) return null;

  const isOverLimit = atLimitMetrics.length > 0;
  const metricsToShow = isOverLimit ? atLimitMetrics : nearLimitMetrics;

  const getMessage = () => {
    if (metricsToShow.length === 0 && showAlways) {
      return 'Upgrade your plan to unlock more features and higher limits.';
    }

    const labels = metricsToShow.map((m) => metricLabels[m] || m);

    if (isOverLimit) {
      return `You've reached your ${labels.join(' and ')} limit. Upgrade to continue.`;
    }

    return `You're approaching your ${labels.join(' and ')} limit. Upgrade to increase your limits.`;
  };

  return (
    <div
      className={`rounded-lg p-4 ${
        isOverLimit
          ? 'bg-red-50 border border-red-200'
          : 'bg-amber-50 border border-amber-200'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
              isOverLimit ? 'bg-red-100' : 'bg-amber-100'
            }`}
          >
            {isOverLimit ? (
              <svg
                className="w-5 h-5 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            ) : (
              <svg
                className="w-5 h-5 text-amber-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                />
              </svg>
            )}
          </div>
          <div>
            <p
              className={`font-medium ${isOverLimit ? 'text-red-800' : 'text-amber-800'}`}
            >
              {isOverLimit ? 'Plan Limit Reached' : 'Approaching Limit'}
            </p>
            <p
              className={`text-sm ${isOverLimit ? 'text-red-600' : 'text-amber-600'}`}
            >
              {getMessage()}
            </p>
          </div>
        </div>
        <Button
          onClick={() => router.push('/billing')}
          className={
            isOverLimit
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-amber-600 hover:bg-amber-700 text-white'
          }
        >
          Upgrade Now
        </Button>
      </div>
    </div>
  );
}
