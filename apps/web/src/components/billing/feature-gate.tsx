'use client';

import { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { useUsage } from '@/providers/usage-provider';

interface FeatureGateProps {
  children: ReactNode;
  metric: string;
  fallback?: ReactNode;
  showOverlay?: boolean;
}

const metricLabels: Record<string, string> = {
  members: 'team members',
  storage: 'storage',
  api_calls: 'API calls',
};

export function FeatureGate({
  children,
  metric,
  fallback,
  showOverlay = true,
}: FeatureGateProps) {
  const router = useRouter();
  const { isAtLimit, isLoading, getUsageByMetric } = useUsage();

  if (isLoading) {
    return <>{children}</>;
  }

  const atLimit = isAtLimit(metric);

  if (!atLimit) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showOverlay) {
    return null;
  }

  const usage = getUsageByMetric(metric);
  const label = metricLabels[metric] || metric;

  return (
    <div className="relative">
      <div className="opacity-50 pointer-events-none select-none">{children}</div>
      <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm rounded-lg">
        <div className="text-center p-6 max-w-sm">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
            <svg
              className="w-6 h-6 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {label.charAt(0).toUpperCase() + label.slice(1)} Limit Reached
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            You've used {usage?.current || 0} of {usage?.limit || 0} {label}. Upgrade
            your plan to add more.
          </p>
          <Button onClick={() => router.push('/billing')}>Upgrade Plan</Button>
        </div>
      </div>
    </div>
  );
}

interface FeatureButtonProps {
  children: ReactNode;
  metric: string;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}

export function FeatureButton({
  children,
  metric,
  onClick,
  className = '',
  disabled = false,
}: FeatureButtonProps) {
  const router = useRouter();
  const { isAtLimit, isLoading } = useUsage();

  const atLimit = !isLoading && isAtLimit(metric);
  const isDisabled = disabled || atLimit;

  const handleClick = () => {
    if (atLimit) {
      router.push('/billing');
    } else if (onClick) {
      onClick();
    }
  };

  return (
    <Button onClick={handleClick} disabled={isDisabled && !atLimit} className={className}>
      {atLimit ? (
        <span className="flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
            />
          </svg>
          Upgrade to Continue
        </span>
      ) : (
        children
      )}
    </Button>
  );
}
