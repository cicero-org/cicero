const PRODUCTION_HOST = 'cicero-coral.vercel.app';

// Same Neon dev endpoint as scripts/refresh-dev-db.ts.
const DEV_ENDPOINT_ID = 'ep-polished-violet-a5z53va9';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

export type AgentLoginEnv = Record<string, string | undefined>;

export type SeedGuardDecision =
  | { ok: true; host: string }
  | { ok: false; reason: string };

export type AgentEmailAndPassword = {
  enabled: boolean;
  disableSignUp: true;
};

function read(env: AgentLoginEnv, key: string): string | undefined {
  const value = env[key];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function hostnameFromOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.hostname.toLowerCase();
  } catch {
    return null;
  }
}

// Preview deploys run with NODE_ENV=production. VERCEL_ENV separates them
// from Production. Off Vercel, NODE_ENV=production keeps email sign-in off.
// A production BETTER_AUTH_URL or SITE_URL forces it off too.
export function isProductionDeployment(env: AgentLoginEnv): boolean {
  if (read(env, 'VERCEL_ENV') === 'production') return true;

  const authHost = hostnameFromOrigin(read(env, 'BETTER_AUTH_URL'));
  const siteHost = hostnameFromOrigin(read(env, 'SITE_URL'));
  if (authHost === PRODUCTION_HOST || siteHost === PRODUCTION_HOST) return true;

  const vercelEnv = read(env, 'VERCEL_ENV');
  if (vercelEnv === 'preview' || vercelEnv === 'development') return false;

  return read(env, 'NODE_ENV') === 'production';
}

export function isAgentLoginEnabled(env: AgentLoginEnv = process.env): boolean {
  if (read(env, 'ENABLE_AGENT_LOGIN') !== 'true') return false;
  return !isProductionDeployment(env);
}

export function emailAndPasswordOptions(
  env: AgentLoginEnv = process.env,
): AgentEmailAndPassword {
  return {
    enabled: isAgentLoginEnabled(env),
    disableSignUp: true,
  };
}

export function postgresHost(connectionUrl: string): string | null {
  try {
    const parsed = new URL(connectionUrl);
    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      return null;
    }
    return parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase() || null;
  } catch {
    return null;
  }
}

export function isNeonDevHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (!host.endsWith('.neon.tech')) return false;
  const label = host.split('.')[0] ?? '';
  return label === DEV_ENDPOINT_ID || label === `${DEV_ENDPOINT_ID}-pooler`;
}

// Loopback or the Neon dev endpoint only. Any other host is refused.
export function evaluateAgentSeedGuards(env: AgentLoginEnv): SeedGuardDecision {
  if (read(env, 'NODE_ENV') === 'production') {
    return { ok: false, reason: 'Refusing: NODE_ENV is production' };
  }
  if (read(env, 'VERCEL_ENV') === 'production') {
    return { ok: false, reason: 'Refusing: VERCEL_ENV is production' };
  }

  const databaseUrl = read(env, 'DRIZZLE_DATABASE_URL');
  if (!databaseUrl) {
    return { ok: false, reason: 'DRIZZLE_DATABASE_URL is not set' };
  }

  const host = postgresHost(databaseUrl);
  if (!host) {
    return {
      ok: false,
      reason: 'DRIZZLE_DATABASE_URL must be a postgres URL with a host',
    };
  }

  if (LOOPBACK_HOSTS.has(host) || isNeonDevHost(host)) {
    return { ok: true, host };
  }

  return {
    ok: false,
    reason: `Refusing: database host is not localhost or the Neon dev endpoint ${DEV_ENDPOINT_ID}`,
  };
}
