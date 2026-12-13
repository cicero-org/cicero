import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import middleware, { config } from '@/middleware';

function middlewareRuns(pathname: string): boolean {
  const matcher = config.matcher[0];
  if (!matcher) return false;
  return new RegExp(`^${matcher}$`).test(pathname);
}

async function locationOf(pathname: string): Promise<string | null> {
  const response = await middleware(
    new NextRequest(`https://cicero-coral.vercel.app${pathname}`),
  );
  return response.headers.get('location');
}

describe('crawler middleware', () => {
  it('does not run middleware for robots.txt or sitemap.xml', () => {
    expect(middlewareRuns('/robots.txt')).toBe(false);
    expect(middlewareRuns('/sitemap.xml')).toBe(false);
    expect(middlewareRuns('/dashboard')).toBe(true);
  });

  it('serves crawler files without a login redirect', async () => {
    expect(await locationOf('/robots.txt')).toBeNull();
    expect(await locationOf('/sitemap.xml')).toBeNull();
  });

  it('leaves /login/agent public so the page can 404 when the flag is off', async () => {
    expect(await locationOf('/login/agent')).toBeNull();
  });

  it('serves the design gallery without a login redirect outside production', async () => {
    expect(process.env.NODE_ENV).not.toBe('production');
    expect(await locationOf('/dev/ui')).toBeNull();
  });

  it('404s the design gallery in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    try {
      const response = await middleware(
        new NextRequest('http://localhost/dev/ui'),
      );
      expect(response.status).toBe(404);
      expect(response.headers.get('location')).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('still redirects private routes when there is no session', async () => {
    expect(await locationOf('/dashboard')).toBe(
      'https://cicero-coral.vercel.app/login?next=%2Fdashboard',
    );
    expect(await locationOf('/api/users/complete-onboarding')).toBe(
      'https://cicero-coral.vercel.app/login?next=%2Fapi%2Fusers%2Fcomplete-onboarding',
    );
  });

  it('lets Explore and player pages through without a session', async () => {
    expect(await locationOf('/explore')).toBeNull();
    expect(await locationOf('/explore/trending-up')).toBeNull();
    const player = await middleware(
      new NextRequest('https://cicero-coral.vercel.app/players/201939'),
    );
    expect(player.headers.get('location')).toBeNull();
    expect(player.status).toBeLessThan(400);
  });

  it('lets unknown public URLs fall through so the designed 404 can render', async () => {
    const unknown = await middleware(
      new NextRequest('https://cicero-coral.vercel.app/this-page-does-not-exist'),
    );
    expect(unknown.headers.get('location')).toBeNull();
    expect(unknown.status).toBeLessThan(400);

    const blogTopic = await middleware(
      new NextRequest(
        'https://cicero-coral.vercel.app/blog/welcome-to-prospect-portfolio',
      ),
    );
    expect(blogTopic.headers.get('location')).toBeNull();
  });

  it('404s invalid player ids instead of sending them to login', async () => {
    const response = await middleware(
      new NextRequest('https://cicero-coral.vercel.app/players/not-an-id'),
    );
    expect(response.status).toBe(404);
    expect(response.headers.get('location')).toBeNull();
  });
});
