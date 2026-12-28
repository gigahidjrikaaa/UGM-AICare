import { afterEach, describe, expect, it } from 'vitest';
import { LANDING_FAQS, PATHWAY_LANES } from '@/components/landing/landingData';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { buildLandingJsonLd } from '@/lib/landingSchema';
import { DEFAULT_SITE_URL, getSiteUrl } from '@/lib/siteUrl';

const ORIGINAL_PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;
const ORIGINAL_NEXTAUTH_URL = process.env.NEXTAUTH_URL;

afterEach(() => {
  if (ORIGINAL_PUBLIC_SITE_URL === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = ORIGINAL_PUBLIC_SITE_URL;
  }
  if (ORIGINAL_NEXTAUTH_URL === undefined) {
    delete process.env.NEXTAUTH_URL;
  } else {
    process.env.NEXTAUTH_URL = ORIGINAL_NEXTAUTH_URL;
  }
});

describe('getSiteUrl', () => {
  it('defaults to the production Vercel domain and strips trailing slashes', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXTAUTH_URL;
    expect(getSiteUrl()).toBe(DEFAULT_SITE_URL);

    process.env.NEXT_PUBLIC_SITE_URL = 'https://custom.example.org///';
    expect(getSiteUrl()).toBe('https://custom.example.org');
  });
});

describe('buildLandingJsonLd', () => {
  it('emits 5 grounded schema.org nodes with 1:1 FAQ and HowTo parity', () => {
    const graph = buildLandingJsonLd('https://ugm-aicare.vercel.app/');
    const serialized = JSON.stringify(graph);

    expect(graph['@context']).toBe('https://schema.org');
    expect(graph['@graph'].map((node) => node['@type'])).toEqual([
      'Organization',
      'WebSite',
      'WebApplication',
      'FAQPage',
      'HowTo',
    ]);

    const faqNode = graph['@graph'].find((node) => node['@type'] === 'FAQPage');
    const faqEntities = faqNode?.mainEntity as Array<{ name: string; acceptedAnswer: { text: string } }>;
    expect(faqEntities).toHaveLength(LANDING_FAQS.length);

    const howToNode = graph['@graph'].find((node) => node['@type'] === 'HowTo');
    const steps = howToNode?.step as Array<{ position: number; name: string }>;
    expect(steps).toHaveLength(PATHWAY_LANES.length);
    expect(steps.map((s) => s.position)).toEqual([1, 2, 3]);

    expect(serialized).not.toContain('AggregateRating');
    expect(serialized).not.toContain('Review');
    expect(serialized).not.toContain('aicare.ina17.com');
    expect(serialized).not.toContain('aicare.sumbu.xyz');
  });
});

describe('robots and sitemap', () => {
  it('allows search discovery AI crawlers and blocks model-training bots', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXTAUTH_URL;

    const config = robots();
    expect(config.sitemap).toBe(`${DEFAULT_SITE_URL}/sitemap.xml`);
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];

    const discoveryRule = rules.find(
      (rule) => Array.isArray(rule.userAgent) && rule.userAgent.includes('OAI-SearchBot'),
    );
    expect(discoveryRule?.userAgent).toEqual(
      expect.arrayContaining(['OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot']),
    );
    expect(discoveryRule?.allow).toBe('/');

    const trainingRule = rules.find(
      (rule) => Array.isArray(rule.userAgent) && rule.userAgent.includes('GPTBot'),
    );
    expect(trainingRule?.userAgent).toEqual(
      expect.arrayContaining(['GPTBot', 'ClaudeBot', 'Google-Extended']),
    );
    expect(trainingRule?.disallow).toBe('/');
  });

  it('excludes auth-gated /activities and includes discovery files in sitemap', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    delete process.env.NEXTAUTH_URL;

    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(`${DEFAULT_SITE_URL}/`);
    expect(urls).toContain(`${DEFAULT_SITE_URL}/about/instruments`);
    expect(urls).toContain(`${DEFAULT_SITE_URL}/llms.txt`);
    expect(urls).toContain(`${DEFAULT_SITE_URL}/llms-full.txt`);
    expect(urls).not.toContain(`${DEFAULT_SITE_URL}/activities`);
  });
});
