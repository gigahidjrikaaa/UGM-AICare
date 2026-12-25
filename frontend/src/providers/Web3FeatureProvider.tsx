'use client';

import type { ReactNode } from 'react';
import { Web3Provider } from '@/providers/Web3Provider';
import OCConnectWrapper from '@/components/OCConnectWrapper';

interface Web3FeatureProviderProps {
  children: ReactNode;
}

/**
 * Route-scoped provider composition for pages that require wallet linking
 * or Open Campus ID OAuth callbacks.
 */
export function Web3FeatureProvider({ children }: Web3FeatureProviderProps) {
  return (
    <Web3Provider>
      <OCConnectWrapper>{children}</OCConnectWrapper>
    </Web3Provider>
  );
}
