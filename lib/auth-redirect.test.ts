import { describe, expect, it } from 'vitest';
import { loginHref, safeNextPath } from '@/lib/auth-redirect';

describe('safeNextPath', () => {
  it('allows relative app paths', () => {
    expect(safeNextPath('/explore')).toBe('/explore');
    expect(safeNextPath('/users/agent-tester')).toBe('/users/agent-tester');
  });

  it('rejects open redirects', () => {
    expect(safeNextPath('https://evil.example')).toBe('/dashboard');
    expect(safeNextPath('//evil.example')).toBe('/dashboard');
    expect(safeNextPath('dashboard')).toBe('/dashboard');
  });
});

describe('loginHref', () => {
  it('adds a safe next query', () => {
    expect(loginHref('/players/201939')).toBe(
      '/login?next=%2Fplayers%2F201939',
    );
  });
});
