/**
 * API Client Instance & React Integration
 */

import { createApiClient, type ApiClient } from './api-client';

// Re-export all types
export * from './api-client';

// API base URL from environment
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// Token storage key
const ACCESS_TOKEN_KEY = 'access_token';

// Storage helpers (client-side only)
function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
}

// Default API client instance
let apiClientInstance: ApiClient | null = null;

export function getApiClient(): ApiClient {
  if (!apiClientInstance) {
    apiClientInstance = createApiClient({
      baseUrl: `${API_BASE_URL}/api`,
      getAccessToken: getStoredToken,
      onUnauthorized: () => {
        clearAccessToken();
        // Redirect to login if needed
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
      },
    });
  }
  return apiClientInstance;
}

// Convenience export for direct usage
export const api = new Proxy({} as ApiClient, {
  get(_, prop) {
    return getApiClient()[prop as keyof ApiClient];
  },
});
