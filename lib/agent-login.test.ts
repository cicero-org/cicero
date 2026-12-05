import { describe, expect, it } from 'vitest';
import {
  emailAndPasswordOptions,
  evaluateAgentSeedGuards,
  isAgentLoginEnabled,
  isNeonDevHost,
} from '@/lib/agent-login';

const DEV_HOST = 'ep-polished-violet-a5z53va9.us-east-2.aws.neon.tech';
const DEV_POOLER = 'ep-polished-violet-a5z53va9-pooler.us-east-2.aws.neon.tech';
const ENABLED = {
  ENABLE_AGENT_LOGIN: 'true',
  NODE_ENV: 'development',
  BETTER_AUTH_URL: 'http://localhost:3000',
};

function databaseUrl(host: string, password = 'secret'): string {
  return `postgresql://neondb_owner:${password}@${host}/neondb`;
}

describe('isAgentLoginEnabled', () => {
  it('is off unless the flag is exactly true', () => {
    expect(isAgentLoginEnabled({})).toBe(false);
    expect(isAgentLoginEnabled({ ENABLE_AGENT_LOGIN: '1' })).toBe(false);
    expect(isAgentLoginEnabled({ ENABLE_AGENT_LOGIN: 'TRUE' })).toBe(false);
    expect(isAgentLoginEnabled(ENABLED)).toBe(true);
    expect(emailAndPasswordOptions(ENABLED)).toEqual({
      enabled: true,
      disableSignUp: true,
    });
  });

  it('stays off in production even when the flag is set', () => {
    expect(
      isAgentLoginEnabled({
        ...ENABLED,
        VERCEL_ENV: 'production',
        NODE_ENV: 'production',
      }),
    ).toBe(false);
    expect(
      isAgentLoginEnabled({
        ...ENABLED,
        NODE_ENV: 'production',
      }),
    ).toBe(false);
    expect(
      isAgentLoginEnabled({
        ENABLE_AGENT_LOGIN: 'true',
        NODE_ENV: 'development',
        BETTER_AUTH_URL: 'https://cicero-coral.vercel.app',
      }),
    ).toBe(false);
    expect(
      isAgentLoginEnabled({
        ENABLE_AGENT_LOGIN: 'true',
        NODE_ENV: 'development',
        SITE_URL: 'https://cicero-coral.vercel.app',
      }),
    ).toBe(false);
  });

  it('stays on for Vercel preview when the flag is set', () => {
    expect(
      isAgentLoginEnabled({
        ENABLE_AGENT_LOGIN: 'true',
        NODE_ENV: 'production',
        VERCEL_ENV: 'preview',
        BETTER_AUTH_URL:
          'https://cicero-git-staging-noel-alfaros-projects.vercel.app',
      }),
    ).toBe(true);
    expect(
      emailAndPasswordOptions({
        ENABLE_AGENT_LOGIN: 'true',
        VERCEL_ENV: 'production',
      }),
    ).toEqual({ enabled: false, disableSignUp: true });
  });
});

describe('evaluateAgentSeedGuards', () => {
  it('accepts loopback and the Neon dev endpoint', () => {
    expect(isNeonDevHost(DEV_HOST)).toBe(true);
    expect(isNeonDevHost(DEV_POOLER)).toBe(true);
    expect(
      isNeonDevHost(
        'ep-polished-violet-a5z53va9-pooler.c-3.us-east-1.aws.neon.tech',
      ),
    ).toBe(true);
    expect(isNeonDevHost('ep-polished-violet-a5z53va9.attacker.com')).toBe(
      false,
    );

    for (const url of [
      'postgresql://localhost/cicero',
      'postgresql://127.0.0.1:5432/cicero',
      'postgresql://[::1]/cicero',
      databaseUrl(DEV_HOST),
      databaseUrl(DEV_POOLER),
    ]) {
      const decision = evaluateAgentSeedGuards({
        NODE_ENV: 'development',
        DRIZZLE_DATABASE_URL: url,
      });
      expect(decision.ok).toBe(true);
    }
  });

  it('refuses production and does not echo the URL', () => {
    const password = 'super-secret-password';
    const url = databaseUrl(
      'ep-prod-example.us-east-2.aws.neon.tech',
      password,
    );
    const decision = evaluateAgentSeedGuards({
      NODE_ENV: 'development',
      DRIZZLE_DATABASE_URL: url,
    });

    expect(decision).toEqual({
      ok: false,
      reason:
        'Refusing: database host is not localhost or the Neon dev endpoint ep-polished-violet-a5z53va9',
    });
    expect(JSON.stringify(decision)).not.toContain(password);
    expect(JSON.stringify(decision)).not.toContain('postgresql://');

    expect(
      evaluateAgentSeedGuards({
        NODE_ENV: 'production',
        DRIZZLE_DATABASE_URL: 'postgresql://127.0.0.1/cicero',
      }),
    ).toEqual({ ok: false, reason: 'Refusing: NODE_ENV is production' });
    expect(
      evaluateAgentSeedGuards({
        NODE_ENV: 'development',
        VERCEL_ENV: 'production',
        DRIZZLE_DATABASE_URL: databaseUrl(DEV_HOST),
      }),
    ).toEqual({ ok: false, reason: 'Refusing: VERCEL_ENV is production' });
    expect(evaluateAgentSeedGuards({ NODE_ENV: 'development' }).ok).toBe(false);
    expect(
      evaluateAgentSeedGuards({
        NODE_ENV: 'development',
        DRIZZLE_DATABASE_URL: 'mysql://127.0.0.1/cicero',
      }).ok,
    ).toBe(false);
  });
});
