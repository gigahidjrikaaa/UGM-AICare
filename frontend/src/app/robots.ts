import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/siteUrl';

const PRIVATE_DISALLOW_PATHS = [
  '/api/',
  '/admin/',
  '/dashboard',
  '/aika',
  '/appointments',
  '/profile',
  '/journaling',
  '/quests',
  '/survey',
  '/proof',
  '/activities',
  '/insights',
  '/peer-support',
  '/onboarding',
  '/signin',
  '/signin-ugm',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/access-denied',
  '/counselor/',
];

const SEARCH_DISCOVERY_BOTS = [
  'Googlebot',
  'Bingbot',
  'OAI-SearchBot',
  'PerplexityBot',
  'Claude-SearchBot',
  'ChatGPT-User',
  'Claude-User',
  'Perplexity-User',
];

const TRAINING_OPT_OUT_BOTS = ['GPTBot', 'ClaudeBot', 'Google-Extended'];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE_DISALLOW_PATHS,
      },
      {
        userAgent: SEARCH_DISCOVERY_BOTS,
        allow: '/',
        disallow: PRIVATE_DISALLOW_PATHS,
      },
      {
        userAgent: TRAINING_OPT_OUT_BOTS,
        disallow: '/',
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
