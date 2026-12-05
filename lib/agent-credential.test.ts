import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { describe, expect, it } from 'vitest';
import { emailAndPasswordOptions } from '@/lib/agent-login';
import {
  AGENT_TEST_NAME,
  readAgentEmail,
  readAgentPassword,
  upsertAgentCredential,
} from '@/lib/agent-credential';

const SECRET = 'test-secret-test-secret-test-secret-32';
const EMAIL = 'agent-tester@example.com';
const PASSWORD = 'first-password';
const NEXT_PASSWORD = 'second-password';

const ENABLED = {
  ENABLE_AGENT_LOGIN: 'true',
  NODE_ENV: 'development',
  BETTER_AUTH_URL: 'http://localhost:3000',
};

type MemoryUser = { id?: string; email?: string };

function createAuth(
  env: Record<string, string | undefined>,
  database: Record<string, unknown[]>,
  emailAndPassword:
    | ReturnType<typeof emailAndPasswordOptions>
    | {
        enabled: true;
        disableSignUp: false;
        autoSignIn: false;
        sendResetPassword: (data: { token: string }) => Promise<void>;
      } = emailAndPasswordOptions(env),
) {
  return betterAuth({
    baseURL: 'http://localhost:3000',
    secret: SECRET,
    database: memoryAdapter(database),
    emailAndPassword,
    rateLimit: { enabled: false },
    logger: { disabled: true },
  });
}

async function post(
  auth: ReturnType<typeof createAuth>,
  path: string,
  body: unknown,
) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost:3000',
      },
      body: JSON.stringify(body),
    }),
  );
}

describe('email and password endpoints', () => {
  it('rejects sign-in and sign-up when the flag is off', async () => {
    const auth = createAuth(
      {},
      { user: [], session: [], account: [], verification: [] },
    );
    const signIn = await post(auth, '/sign-in/email', {
      email: EMAIL,
      password: PASSWORD,
    });
    const signUp = await post(auth, '/sign-up/email', {
      name: AGENT_TEST_NAME,
      email: EMAIL,
      password: PASSWORD,
    });

    expect(signIn.status).toBe(400);
    expect(await signIn.json()).toMatchObject({
      code: 'EMAIL_PASSWORD_DISABLED',
    });
    expect(signUp.status).toBe(400);
    expect(await signUp.json()).toMatchObject({
      code: 'EMAIL_PASSWORD_SIGN_UP_DISABLED',
    });
  });

  it('rejects sign-in when the flag is on in production', async () => {
    const auth = createAuth(
      {
        ENABLE_AGENT_LOGIN: 'true',
        VERCEL_ENV: 'production',
        NODE_ENV: 'production',
      },
      { user: [], session: [], account: [], verification: [] },
    );
    const signIn = await post(auth, '/sign-in/email', {
      email: EMAIL,
      password: PASSWORD,
    });

    expect(signIn.status).toBe(400);
    expect(await signIn.json()).toMatchObject({
      code: 'EMAIL_PASSWORD_DISABLED',
    });
  });

  it('keeps signup disabled when sign-in is enabled', async () => {
    const auth = createAuth(ENABLED, {
      user: [],
      session: [],
      account: [],
      verification: [],
    });
    const signUp = await post(auth, '/sign-up/email', {
      name: AGENT_TEST_NAME,
      email: EMAIL,
      password: PASSWORD,
    });
    const signIn = await post(auth, '/sign-in/email', {
      email: EMAIL,
      password: PASSWORD,
    });

    expect(signUp.status).toBe(400);
    expect(await signUp.json()).toMatchObject({
      code: 'EMAIL_PASSWORD_SIGN_UP_DISABLED',
    });
    expect(signIn.status).toBe(401);
  });
});

describe('upsertAgentCredential', () => {
  it('creates the user and updates the password on the next run', async () => {
    const memory: {
      user: MemoryUser[];
      session: unknown[];
      account: unknown[];
      verification: unknown[];
    } = { user: [], session: [], account: [], verification: [] };
    let resetToken: string | undefined;
    const seedAuth = createAuth(ENABLED, memory, {
      enabled: true,
      disableSignUp: false,
      autoSignIn: false,
      sendResetPassword: async ({ token }) => {
        resetToken = token;
      },
    });
    const publicAuth = createAuth(ENABLED, memory);

    const findUserIdByEmail = async (email: string) =>
      memory.user.find((user) => user.email === email)?.id ?? null;
    const userExists = async (id: string) =>
      memory.user.some((user) => user.id === id);
    const input = {
      auth: seedAuth,
      email: EMAIL,
      name: AGENT_TEST_NAME,
      findUserIdByEmail,
      userExists,
      clearResetToken: () => {
        resetToken = undefined;
      },
      readResetToken: () => resetToken,
    };

    const createdId = await upsertAgentCredential({
      ...input,
      password: PASSWORD,
    });
    const updatedId = await upsertAgentCredential({
      ...input,
      password: NEXT_PASSWORD,
    });

    expect(updatedId).toBe(createdId);
    await expect(
      publicAuth.api.signUpEmail({
        body: { name: AGENT_TEST_NAME, email: EMAIL, password: NEXT_PASSWORD },
      }),
    ).rejects.toMatchObject({
      body: { code: 'EMAIL_PASSWORD_SIGN_UP_DISABLED' },
    });
    await expect(
      publicAuth.api.signInEmail({
        body: { email: EMAIL, password: PASSWORD },
      }),
    ).rejects.toBeTruthy();
    const signedIn = await publicAuth.api.signInEmail({
      body: { email: EMAIL, password: NEXT_PASSWORD },
    });
    expect(signedIn.user.id).toBe(createdId);
  });

  it('rejects a missing email or a short password', () => {
    expect(() => readAgentEmail('not-an-email')).toThrow(/AGENT_TEST_EMAIL/);
    expect(() => readAgentPassword('short')).toThrow(/AGENT_TEST_PASSWORD/);
    expect(readAgentEmail(' Agent@Example.com ')).toBe('agent@example.com');
  });
});
