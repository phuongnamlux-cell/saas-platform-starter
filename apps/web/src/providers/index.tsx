'use client';

import { ReactNode } from 'react';
import { AuthProvider } from './auth-provider';
import { OrgProvider } from './org-provider';
import { UsageProvider } from './usage-provider';
import { Toaster } from 'sonner';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <OrgProvider>
        <UsageProvider>
          {children}
          <Toaster position="top-right" richColors />
        </UsageProvider>
      </OrgProvider>
    </AuthProvider>
  );
}

export { useAuth } from './auth-provider';
export { useOrg } from './org-provider';
export { useUsage } from './usage-provider';
