const PRODUCTION_SITE_URL = 'https://cicero-coral.vercel.app';

export const PUBLIC_SITEMAP_PATHS = [
  '/',
  '/learn',
  '/about-us',
  '/blog',
  '/login',
] as const;

export const DISALLOWED_PATHS = [
  '/dashboard',
  '/explore',
  '/notifications',
  '/settings',
  '/players',
  '/users',
  '/onboarding',
  '/login/agent',
  '/api',
] as const;

function originOf(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export function getSiteUrl(): string {
  return (
    originOf(process.env.SITE_URL) ??
    originOf(process.env.BETTER_AUTH_URL) ??
    originOf(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    originOf(process.env.VERCEL_URL) ??
    PRODUCTION_SITE_URL
  );
}

export function absoluteUrl(path: string): string {
  const origin = getSiteUrl();
  if (path === '/' || path === '') return origin;
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}
