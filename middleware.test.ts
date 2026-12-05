import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import middleware, { config } from '@/middleware';

function middlewareRuns(pathname: string): boolean {
  const matcher = config.matcher[0];
  if (!matcher) return false;
  return new RegExp(`^${matcher}$`).test(pathname);
}

function locationOf(pathname: string): string | null {
  const response = middleware(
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

  it('serves crawler files without a login redirect', () => {
    expect(locationOf('/robots.txt')).toBeNull();
    expect(locationOf('/sitemap.xml')).toBeNull();
  });

  it('leaves /login/agent public so the page can 404 when the flag is off', () => {
    expect(locationOf('/login/agent')).toBeNull();
  });

  it('still redirects signed-in routes when there is no session', () => {
    expect(locationOf('/dashboard')).toBe(
      'https://cicero-coral.vercel.app/login',
    );
    expect(locationOf('/api/users/complete-onboarding')).toBe(
      'https://cicero-coral.vercel.app/login',
    );
  });
});
