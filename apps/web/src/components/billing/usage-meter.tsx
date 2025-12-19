'use client';

import { useUsage } from '@/providers/usage-provider';

interface UsageMeterProps {
  metric: string;
  showLabel?: boolean;
  showValues?: boolean;
  className?: string;
}

const metricLabels: Record<string, string> = {
  members: 'Team Members',
  storage: 'Storage',
  api_calls: 'API Calls',
};

const formatValue = (metric: string, value: number): string => {
  if (metric === 'storage') {
    if (value >= 1024) {
      return `${(value / 1024).toFixed(1)} TB`;
    }
    if (value >= 1) {
      return `${value} GB`;
    }
    return `${Math.round(value * 1024)} MB`;
  }

  if (metric === 'api_calls') {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return value.toString();
  }

  return value.toString();
};

export function UsageMeter({
  metric,
  showLabel = true,
  showValues = true,
  className = '',
}: UsageMeterProps) {
  const { getUsageByMetric, isLoading } = useUsage();

  const usage = getUsageByMetric(metric);

  if (isLoading || !usage) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="h-4 bg-gray-200 rounded mb-2 w-24" />
        <div className="h-2 bg-gray-200 rounded w-full" />
      </div>
    );
  }

  const getBarColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-red-500';
    if (percentage >= 80) return 'bg-amber-500';
    return 'bg-blue-600';
  };

  const label = metricLabels[metric] || metric;

  return (
    <div className={className}>
      {(showLabel || showValues) && (
        <div className="flex items-center justify-between text-sm mb-1">
          {showLabel && <span className="text-gray-600">{label}</span>}
          {showValues && (
            <span className="font-medium">
              {formatValue(metric, usage.current)} / {formatValue(metric, usage.limit)}
            </span>
          )}
        </div>
      )}
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-300 ${getBarColor(usage.percentage)}`}
          style={{ width: `${Math.min(usage.percentage, 100)}%` }}
        />
      </div>
      {usage.percentage >= 80 && (
        <p
          className={`text-xs mt-1 ${usage.percentage >= 100 ? 'text-red-600' : 'text-amber-600'}`}
        >
          {usage.percentage >= 100
            ? 'Limit reached - upgrade to continue'
            : `${100 - usage.percentage}% remaining`}
        </p>
      )}
    </div>
  );
}

export function UsageOverview({ className = '' }: { className?: string }) {
  const { usage, isLoading } = useUsage();

  if (isLoading) {
    return (
      <div className={`space-y-4 ${className}`}>
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded mb-2 w-24" />
            <div className="h-2 bg-gray-200 rounded w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {usage.map((u) => (
        <UsageMeter key={u.metric} metric={u.metric} />
      ))}
    </div>
  );
}
