"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { en } from './en';
import { id as idDict } from './id';

export type Locale = 'en' | 'id';

type I18nContextType = {
  locale: Locale;
  t: (key: string, fallback?: string) => string;
  setLocale: (loc: Locale) => void;
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

const DICTS: Record<Locale, Record<string, string>> = {
  en,
  id: idDict,
};

type I18nProviderProps = {
  children: React.ReactNode;
  storageKey?: string;
};

// Indonesian-first: UGM students are the audience and Aika converses in
// Indonesian. English remains available via the locale dictionaries.
const DEFAULT_LOCALE: Locale = 'id';

const listeners = new Set<() => void>();
const fallbackLocales = new Map<string, Locale>();

function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }
  const handleStorage = () => listener();
  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}

function emitLocaleChange(): void {
  listeners.forEach((listener) => listener());
}

function readStoredLocale(storageKey: string): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (saved === 'en' || saved === 'id') return saved;
    return fallbackLocales.get(storageKey) ?? DEFAULT_LOCALE;
  } catch {
    return fallbackLocales.get(storageKey) ?? DEFAULT_LOCALE;
  }
}

function getServerSnapshot(): Locale {
  return DEFAULT_LOCALE;
}

export function I18nProvider({ children, storageKey = 'app_locale' }: I18nProviderProps) {
  const getSnapshot = useCallback(() => readStoredLocale(storageKey), [storageKey]);
  const locale = useSyncExternalStore(subscribeLocale, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback(
    (loc: Locale) => {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(storageKey, loc);
        fallbackLocales.delete(storageKey);
      } catch {
        fallbackLocales.set(storageKey, loc);
      }
      emitLocaleChange();
    },
    [storageKey],
  );

  const dict = DICTS[locale] ?? idDict;

  const t = useMemo(() => {
    return (key: string, fallback?: string) => dict[key] ?? fallback ?? key;
  }, [dict]);

  const value = useMemo(() => ({ locale, t, setLocale }), [locale, t, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}

