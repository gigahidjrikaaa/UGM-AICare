'use client';

import '@rainbow-me/rainbowkit/styles.css';
import { getDefaultConfig, RainbowKitProvider } from '@rainbow-me/rainbowkit';
import { WagmiProvider } from 'wagmi';
import { defineChain } from 'viem';

// Polyfill localStorage for server-side rendering when unavailable or incomplete
if (
  typeof window === 'undefined' &&
  (typeof globalThis.localStorage === 'undefined' ||
    typeof globalThis.localStorage.getItem !== 'function')
) {
  const ssrStorage: Storage = {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
    clear: () => undefined,
    key: () => null,
    length: 0,
  };
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      value: ssrStorage,
      configurable: true,
      writable: true,
    });
  } catch {
    // Ignore if the runtime defines a non-configurable global localStorage
  }
}

// Define SOMNIA Testnet (Chain ID: 50312)
const somniaTestnet = defineChain({
  id: 50312,
  name: 'SOMNIA Testnet',
  network: 'somnia-testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'SOMNIA Testnet Token',
    symbol: 'STT',
  },
  rpcUrls: {
    default: { http: ['https://dream-rpc.somnia.network'] },
    public: { http: ['https://dream-rpc.somnia.network'] },
  },
  blockExplorers: {
    default: {
      name: 'Shannon Explorer',
      url: 'https://shannon-explorer.somnia.network',
    },
  },
  testnet: true,
});

// Define SOMNIA Mainnet (Chain ID: 5031)
const somniaMainnet = defineChain({
  id: 5031,
  name: 'SOMNIA',
  network: 'somnia',
  nativeCurrency: {
    decimals: 18,
    name: 'SOMNIA',
    symbol: 'SOMNIA',
  },
  rpcUrls: {
    default: { http: ['https://rpc.somnia.network'] },
    public: { http: ['https://rpc.somnia.network'] },
  },
  blockExplorers: {
    default: {
      name: 'SOMNIA Explorer',
      url: 'https://explorer.somnia.network',
    },
  },
  testnet: false,
});

// Define Open Campus CodeX (EDU Chain Testnet, Chain ID: 656476)
// This is the chain used by the OCID badge smart contracts.
const eduChainTestnet = defineChain({
  id: 656476,
  name: 'Open Campus Codex Sepolia',
  network: 'edu-chain-testnet',
  nativeCurrency: {
    decimals: 18,
    name: 'EDU',
    symbol: 'EDU',
  },
  rpcUrls: {
    default: { http: ['https://rpc.open-campus-codex.gelato.digital'] },
    public: { http: ['https://rpc.open-campus-codex.gelato.digital'] },
  },
  blockExplorers: {
    default: {
      name: 'Open Campus Explorer',
      url: 'https://opencampus-codex.blockscout.com',
    },
  },
  testnet: true,
});

// Wagmi configuration with EDU Chain and SOMNIA chains
const config = getDefaultConfig({
  appName: 'UGM-AICare',
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'YOUR_PROJECT_ID_HERE',
  chains: [eduChainTestnet, somniaTestnet, somniaMainnet],
  ssr: true,
});

/**
 * Web3Provider
 *
 * Wraps route-scoped Web3 features with wagmi and RainbowKit providers.
 * Relies on the root `QueryProvider` in `RootLayout` instead of creating
 * a duplicate `QueryClient`, and always renders providers to avoid
 * unmounting/remounting the React tree during hydration.
 */
export function Web3Provider({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <RainbowKitProvider>{children}</RainbowKitProvider>
    </WagmiProvider>
  );
}
