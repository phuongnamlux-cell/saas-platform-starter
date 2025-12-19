'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { getApiClient, UsageResponse } from '@/lib/api';
import { useOrg } from './org-provider';

interface UsageContextType {
  usage: UsageResponse[];
  isLoading: boolean;
  refetch: () => Promise<void>;
  getUsageByMetric: (metric: string) => UsageResponse | undefined;
  isNearLimit: (metric: string, threshold?: number) => boolean;
  isAtLimit: (metric: string) => boolean;
}

const UsageContext = createContext<UsageContextType | null>(null);

export function UsageProvider({ children }: { children: ReactNode }) {
  const { currentOrg } = useOrg();
  const [usage, setUsage] = useState<UsageResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsage = useCallback(async () => {
    if (!currentOrg) {
      setUsage([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const api = getApiClient();
      const response = await api.billing.getUsage(currentOrg.id);
      setUsage(response as UsageResponse[]);
    } catch {
      setUsage([]);
    } finally {
      setIsLoading(false);
    }
  }, [currentOrg]);

  useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  const getUsageByMetric = useCallback(
    (metric: string) => usage.find((u) => u.metric === metric),
    [usage]
  );

  const isNearLimit = useCallback(
    (metric: string, threshold = 80) => {
      const u = getUsageByMetric(metric);
      return u ? u.percentage >= threshold : false;
    },
    [getUsageByMetric]
  );

  const isAtLimit = useCallback(
    (metric: string) => {
      const u = getUsageByMetric(metric);
      return u ? u.current >= u.limit : false;
    },
    [getUsageByMetric]
  );

  return (
    <UsageContext.Provider
      value={{
        usage,
        isLoading,
        refetch: fetchUsage,
        getUsageByMetric,
        isNearLimit,
        isAtLimit,
      }}
    >
      {children}
    </UsageContext.Provider>
  );
}

export function useUsage() {
  const context = useContext(UsageContext);
  if (!context) {
    throw new Error('useUsage must be used within a UsageProvider');
  }
  return context;
}
