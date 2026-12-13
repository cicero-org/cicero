import { afterEach, describe, expect, it } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { absoluteUrl, getSiteUrl } from '@/lib/site';

const ENV_KEYS = [
  'SITE_URL',
  'BETTER_AUTH_URL',
  'VERCEL_PROJECT_PRODUCTION_URL',
  'VERCEL_URL',
] as const;

const originalEnv = Object.fromEntries(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);

function restoreEnv() {
  for (const key of ENV_KEYS) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

describe('getSiteUrl', () => {
  afterEach(() => {
    restoreEnv();
  });

  it('prefers SITE_URL when it is set', () => {
    process.env.SITE_URL = 'https://preview.example/';
    process.env.BETTER_AUTH_URL = 'https://auth.example';
    expect(getSiteUrl()).toBe('https://preview.example');
  });

  it('uses BETTER_AUTH_URL when SITE_URL is unset', () => {
    delete process.env.SITE_URL;
    process.env.BETTER_AUTH_URL = 'http://localhost:3000/';
    expect(getSiteUrl()).toBe('http://localhost:3000');
  });

  it('falls back to the Vercel production host', () => {
    delete process.env.SITE_URL;
    delete process.env.BETTER_AUTH_URL;
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'cicero-coral.vercel.app';
    expect(getSiteUrl()).toBe('https://cicero-coral.vercel.app');
  });

  it('falls back to VERCEL_URL', () => {
    delete process.env.SITE_URL;
    delete process.env.BETTER_AUTH_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.VERCEL_URL =
      'cicero-git-staging-noel-alfaros-projects.vercel.app';
    expect(getSiteUrl()).toBe(
      'https://cicero-git-staging-noel-alfaros-projects.vercel.app',
    );
  });

  it('falls back to the existing production Vercel URL', () => {
    for (const key of ENV_KEYS) delete process.env[key];
    expect(getSiteUrl()).toBe('https://cicero-coral.vercel.app');
  });
});

describe('crawler files', () => {
  afterEach(() => {
    restoreEnv();
  });

  it('points robots.txt at the sitemap and blocks app and API routes', () => {
    process.env.SITE_URL = 'https://cicero-coral.vercel.app';
    const result = robots();
    const rules = Array.isArray(result.rules) ? result.rules[0] : result.rules;

    expect(result.sitemap).toBe('https://cicero-coral.vercel.app/sitemap.xml');
    expect(rules?.allow).toBe('/');
    expect(rules?.disallow).toEqual(
      expect.arrayContaining([
        '/dashboard',
        '/notifications',
        '/settings',
        '/onboarding',
        '/login/agent',
        '/api',
      ]),
    );
    expect(rules?.disallow).not.toContain('/explore');
    expect(rules?.disallow).not.toContain('/players');
    expect(rules?.disallow).not.toContain('/users');
    expect(rules?.disallow).not.toContain('/accounts');
    expect(rules?.disallow).not.toContain('/learn');
    expect(rules?.disallow).not.toContain('/about-us');
  });

  it('lists public pages and skips signed-in routes', () => {
    process.env.SITE_URL = 'https://cicero-coral.vercel.app';
    const urls = sitemap().map((entry) => entry.url);

    expect(urls).toEqual([
      'https://cicero-coral.vercel.app',
      'https://cicero-coral.vercel.app/explore',
      'https://cicero-coral.vercel.app/learn',
      'https://cicero-coral.vercel.app/about-us',
      'https://cicero-coral.vercel.app/blog',
      'https://cicero-coral.vercel.app/login',
    ]);
    expect(urls.some((url) => url.includes('/dashboard'))).toBe(false);
    expect(urls.some((url) => url.includes('/api'))).toBe(false);
    expect(absoluteUrl('/sitemap.xml')).toBe(
      'https://cicero-coral.vercel.app/sitemap.xml',
    );
  });
});
