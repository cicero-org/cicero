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

  it('still redirects signed-in routes when there is no session', async () => {
    expect(await locationOf('/dashboard')).toBe(
      'https://cicero-coral.vercel.app/login',
    );
    expect(await locationOf('/api/users/complete-onboarding')).toBe(
      'https://cicero-coral.vercel.app/login',
    );
    expect(await locationOf('/players/not-an-id')).toBe(
      'https://cicero-coral.vercel.app/login',
    );
  });
});
