'use client';

import { useState } from 'react';
import { useOrg } from '@/providers';
import { cn } from '@/lib/utils';

export function OrgSwitcher() {
  const { orgs, currentOrg, switchOrg, isLoading } = useOrg();
  const [isOpen, setIsOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="animate-pulse h-10 w-48 bg-gray-200 rounded-lg" />
    );
  }

  if (orgs.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      <button
        type="button"
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="w-6 h-6 bg-blue-600 text-white rounded flex items-center justify-center text-xs font-bold">
          {currentOrg?.name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-[150px] truncate">{currentOrg?.name}</span>
        <svg
          className={cn('w-4 h-4 transition-transform', isOpen && 'rotate-180')}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
            <div className="p-2">
              <p className="px-3 py-2 text-xs font-medium text-gray-500 uppercase">
                Your organizations
              </p>
              {orgs.map((org) => (
                <button
                  key={org.id}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2 text-sm rounded-lg hover:bg-gray-100',
                    currentOrg?.id === org.id && 'bg-blue-50 text-blue-700'
                  )}
                  onClick={() => {
                    switchOrg(org.id);
                    setIsOpen(false);
                  }}
                >
                  <span className="w-8 h-8 bg-blue-600 text-white rounded flex items-center justify-center text-sm font-bold">
                    {org.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="text-left">
                    <p className="font-medium">{org.name}</p>
                    <p className="text-xs text-gray-500">{org.role}</p>
                  </div>
                  {currentOrg?.id === org.id && (
                    <svg
                      className="w-4 h-4 ml-auto text-blue-600"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </div>
            <div className="border-t border-gray-200 p-2">
              <a
                href="/settings/organizations/new"
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
                Create organization
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
