'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getApiClient } from '@/lib/api';

interface Org {
  id: string;
  name: string;
  slug: string;
  role: string;
  permissions: string[];
}

interface OrgContextType {
  orgs: Org[];
  currentOrg: Org | null;
  isLoading: boolean;
  switchOrg: (orgId: string) => void;
  refetch: () => Promise<void>;
}

const OrgContext = createContext<OrgContextType | null>(null);

const ORG_STORAGE_KEY = 'current_org_id';

export function OrgProvider({ children }: { children: ReactNode }) {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [currentOrg, setCurrentOrg] = useState<Org | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrgs = async () => {
    try {
      const api = getApiClient();
      const response = await api.orgs.list();
      const orgList = (response.data || []) as Org[];
      setOrgs(orgList);

      // Restore saved org or pick first
      const savedOrgId = localStorage.getItem(ORG_STORAGE_KEY);
      const savedOrg = orgList.find((o) => o.id === savedOrgId);
      setCurrentOrg(savedOrg || orgList[0] || null);
    } catch {
      setOrgs([]);
      setCurrentOrg(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrgs();
  }, []);

  const switchOrg = (orgId: string) => {
    const org = orgs.find((o) => o.id === orgId);
    if (org) {
      setCurrentOrg(org);
      localStorage.setItem(ORG_STORAGE_KEY, orgId);
    }
  };

  return (
    <OrgContext.Provider
      value={{
        orgs,
        currentOrg,
        isLoading,
        switchOrg,
        refetch: fetchOrgs,
      }}
    >
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const context = useContext(OrgContext);
  if (!context) {
    throw new Error('useOrg must be used within an OrgProvider');
  }
  return context;
}
