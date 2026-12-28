import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/siteUrl';

const publicRoutes: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  priority: number;
}> = [
  { path: '/', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/about', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/about/features', changeFrequency: 'weekly', priority: 0.85 },
  { path: '/about/research', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/about/instruments', changeFrequency: 'monthly', priority: 0.75 },
  { path: '/about/aika', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/about/privacy', changeFrequency: 'monthly', priority: 0.75 },
  { path: '/resources', changeFrequency: 'weekly', priority: 0.9 },
  { path: '/carequest', changeFrequency: 'weekly', priority: 0.7 },
  { path: '/privacy', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.5 },
  { path: '/llms.txt', changeFrequency: 'monthly', priority: 0.6 },
  { path: '/llms-full.txt', changeFrequency: 'monthly', priority: 0.55 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();

  return publicRoutes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
