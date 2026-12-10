import { afterEach, describe, expect, it, vi } from 'vitest';

const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
);

vi.mock('next/navigation', () => ({
  notFound,
}));

vi.mock('@/components/auth/agent-login-form', () => ({
  AgentLoginForm: () => null,
}));

import AgentLoginPage, { metadata } from './page';

const ENV_KEYS = [
  'ENABLE_AGENT_LOGIN',
  'VERCEL_ENV',
  'BETTER_AUTH_URL',
  'SITE_URL',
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

describe('agent login page', () => {
  afterEach(() => {
    restoreEnv();
    notFound.mockClear();
  });

  it('is noindex', () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('returns 404 when the flag is off', () => {
    delete process.env.ENABLE_AGENT_LOGIN;
    expect(() => AgentLoginPage()).toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalledOnce();
  });

  it('returns 404 in production even when the flag is on', () => {
    process.env.ENABLE_AGENT_LOGIN = 'true';
    process.env.VERCEL_ENV = 'production';
    expect(() => AgentLoginPage()).toThrow('NEXT_NOT_FOUND');
  });

  it('renders the form when the flag is on outside production', () => {
    process.env.ENABLE_AGENT_LOGIN = 'true';
    process.env.BETTER_AUTH_URL = 'http://localhost:3000';
    delete process.env.VERCEL_ENV;
    delete process.env.SITE_URL;
    expect(AgentLoginPage()).toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
  });
});
