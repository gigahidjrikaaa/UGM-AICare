'use client';

import { usePathname } from 'next/navigation';
import ParticleBackground from './ParticleBackground';
import type { AmbientMotionPreset } from './ambientMotionConfig';

export type AmbientParticleTier = 'include' | 'subtle';

export interface AmbientParticleConfig {
  tier: AmbientParticleTier;
  count: number;
  opacityClassName: string;
  speed: number;
  interactive: boolean;
  motionPreset: AmbientMotionPreset;
}

interface RouteRule {
  prefixes: readonly string[];
  config: AmbientParticleConfig | null;
}

// Ordered from most-specific / explicit exclusions first to prevent accidental matches.
// `/carequest` is excluded here because `CareQuestLayout` owns its own single
// `ParticleBackground` mount (with its gameplay pause and user Pause/Play toggle).
// `/admin` and `/counselor` login pages are exact-matched separately below so that
// protected clinical/ops subroutes stay static and uncluttered.
const EXACT_ROUTE_CONFIGS: Readonly<Record<string, AmbientParticleConfig | null>> = {
  '/': {
    tier: 'include',
    count: 24,
    opacityClassName: 'opacity-75',
    speed: 0.85,
    interactive: true,
    motionPreset: 'sanctuary',
  },
  '/admin': {
    tier: 'include',
    count: 18,
    opacityClassName: 'opacity-55',
    speed: 0.7,
    interactive: true,
    motionPreset: 'calm',
  },
  '/counselor': {
    tier: 'include',
    count: 18,
    opacityClassName: 'opacity-55',
    speed: 0.7,
    interactive: true,
    motionPreset: 'calm',
  },
};

const PREFIX_ROUTE_RULES: readonly RouteRule[] = [
  // Excluded routes (zero canvas, zero RAF overhead)
  {
    prefixes: [
      '/carequest',
      '/admin',
      '/counselor',
      '/api',
      '/redirect',
      '/privacy',
      '/resources',
      '/activities',
      '/insights',
      '/peer-support',
    ],
    config: null,
  },
  // Included routes — auth flows
  {
    prefixes: ['/signin', '/signin-ugm', '/signup', '/forgot-password', '/reset-password'],
    config: {
      tier: 'include',
      count: 20,
      opacityClassName: 'opacity-65',
      speed: 0.75,
      interactive: true,
      motionPreset: 'calm',
    },
  },
  // Included routes — onboarding wizard
  {
    prefixes: ['/onboarding'],
    config: {
      tier: 'include',
      count: 22,
      opacityClassName: 'opacity-65',
      speed: 0.75,
      interactive: true,
      motionPreset: 'calm',
    },
  },
  // Included routes — student hubs
  {
    prefixes: ['/dashboard', '/quests', '/profile'],
    config: {
      tier: 'include',
      count: 18,
      opacityClassName: 'opacity-50',
      speed: 0.7,
      interactive: true,
      motionPreset: 'calm',
    },
  },
  // Included routes — calm error recovery
  {
    prefixes: ['/access-denied'],
    config: {
      tier: 'include',
      count: 14,
      opacityClassName: 'opacity-50',
      speed: 0.6,
      interactive: false,
      motionPreset: 'calm',
    },
  },
  // Subtle routes — chat & reflective writing focus
  {
    prefixes: ['/aika', '/journaling'],
    config: {
      tier: 'subtle',
      count: 10,
      opacityClassName: 'opacity-25',
      speed: 0.45,
      interactive: false,
      motionPreset: 'whisper',
    },
  },
  // Subtle routes — forms, booking, verification & counselor profiles
  {
    prefixes: ['/appointments', '/counselors', '/proof', '/survey'],
    config: {
      tier: 'subtle',
      count: 12,
      opacityClassName: 'opacity-35',
      speed: 0.55,
      interactive: false,
      motionPreset: 'whisper',
    },
  },
  // Subtle routes — reading-heavy documentation & terms
  {
    prefixes: ['/about', '/terms'],
    config: {
      tier: 'subtle',
      count: 12,
      opacityClassName: 'opacity-30',
      speed: 0.5,
      interactive: false,
      motionPreset: 'whisper',
    },
  },
];

function normalizePathname(pathname: string): string {
  const withoutQuery = pathname.split('?')[0]?.split('#')[0] ?? '';
  if (!withoutQuery || withoutQuery === '/') return '/';
  const normalized = withoutQuery.endsWith('/') ? withoutQuery.slice(0, -1) : withoutQuery;
  return normalized || '/';
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * Resolves the ambient particle configuration for a pathname according to the
 * route relevance matrix. Returns `null` for excluded or unmatched routes so
 * no canvas or animation loop is mounted.
 */
export function resolveParticleConfig(pathname: string | null | undefined): AmbientParticleConfig | null {
  if (!pathname) return null;
  const normalized = normalizePathname(pathname);

  if (Object.prototype.hasOwnProperty.call(EXACT_ROUTE_CONFIGS, normalized)) {
    return EXACT_ROUTE_CONFIGS[normalized];
  }

  for (const rule of PREFIX_ROUTE_RULES) {
    if (rule.prefixes.some((prefix) => matchesPrefix(normalized, prefix))) {
      return rule.config;
    }
  }

  return null;
}

interface AmbientParticleLayerProps {
  className?: string;
}

/**
 * Route-aware wrapper around the single-canvas `ParticleBackground`.
 * Mirrors `FooterWrapper` so mount/exclusion rules stay centralized and testable.
 * Delegates `prefers-reduced-motion`, `document.hidden`, and fine-pointer hover
 * checks directly to `ParticleBackground`.
 */
export default function AmbientParticleLayer({ className = '' }: AmbientParticleLayerProps) {
  const pathname = usePathname();
  const config = resolveParticleConfig(pathname);

  if (!config) {
    return null;
  }

  const combinedClassName = ['z-0', config.opacityClassName, className]
    .filter(Boolean)
    .join(' ');

  return (
    <ParticleBackground
      count={config.count}
      speed={config.speed}
      interactive={config.interactive}
      motionPreset={config.motionPreset}
      className={combinedClassName}
    />
  );
}
