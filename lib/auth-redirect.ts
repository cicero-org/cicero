/** Same-origin path only — blocks open redirects via `next`. */
export function safeNextPath(
  raw: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  if (value.includes('://')) return fallback;
  return value;
}

export function loginHref(next?: string | null): string {
  if (!next) return '/login';
  const path = safeNextPath(next, '');
  if (!path) return '/login';
  return `/login?next=${encodeURIComponent(path)}`;
}
