import {createContext, useCallback, useContext, useMemo, useState} from 'react';
import type {ReactNode} from 'react';
import {createApiClient, normalizeApiBaseUrl} from '../lib/apiClient';

const STORAGE_KEY = 'worklog.apiBaseUrl';
const DEFAULT_BASE_URL =
  typeof import.meta.env.VITE_API_BASE_URL === 'string' &&
  import.meta.env.VITE_API_BASE_URL.trim()
    ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
    : '/api';

interface ApiConfigContextValue {
  apiBaseUrl: string;
  defaultApiBaseUrl: string;
  isCustomUrl: boolean;
  client: ReturnType<typeof createApiClient>;
  setApiBaseUrl: (nextUrl: string) => string;
  resetApiBaseUrl: () => void;
}

const ApiConfigContext = createContext<ApiConfigContextValue | null>(null);

function readInitialBaseUrl(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return normalizeApiBaseUrl(saved);
    }
  } catch {
    // Ignore storage read errors or invalid stored values
  }
  return DEFAULT_BASE_URL;
}

export function ApiConfigProvider({children}: {children: ReactNode}) {
  const [apiBaseUrl, setBaseUrlState] = useState<string>(readInitialBaseUrl);

  const setApiBaseUrl = useCallback((nextUrl: string): string => {
    const normalized = normalizeApiBaseUrl(nextUrl);
    setBaseUrlState(normalized);
    try {
      if (normalized === DEFAULT_BASE_URL) {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, normalized);
      }
    } catch {
      // Ignore storage quota errors
    }
    return normalized;
  }, []);

  const resetApiBaseUrl = useCallback(() => {
    setBaseUrlState(DEFAULT_BASE_URL);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const client = useMemo(() => createApiClient(apiBaseUrl), [apiBaseUrl]);

  const value = useMemo<ApiConfigContextValue>(
    () => ({
      apiBaseUrl,
      defaultApiBaseUrl: DEFAULT_BASE_URL,
      isCustomUrl: apiBaseUrl !== DEFAULT_BASE_URL,
      client,
      setApiBaseUrl,
      resetApiBaseUrl,
    }),
    [apiBaseUrl, client, setApiBaseUrl, resetApiBaseUrl],
  );

  return (
    <ApiConfigContext.Provider value={value}>
      {children}
    </ApiConfigContext.Provider>
  );
}

export function useApiConfig(): ApiConfigContextValue {
  const ctx = useContext(ApiConfigContext);
  if (!ctx) {
    throw new Error('useApiConfig must be used inside ApiConfigProvider.');
  }
  return ctx;
}
