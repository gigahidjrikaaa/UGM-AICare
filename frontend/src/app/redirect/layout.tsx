import type { ReactNode } from 'react';
import { Web3FeatureProvider } from '@/providers/Web3FeatureProvider';

export default function RedirectLayout({ children }: { children: ReactNode }) {
  return <Web3FeatureProvider>{children}</Web3FeatureProvider>;
}
