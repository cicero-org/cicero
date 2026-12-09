import { betterAuth } from 'better-auth';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { describe, expect, it } from 'vitest';
import { emailAndPasswordOptions } from '@/lib/agent-login';
import {
  AGENT_TEST_NAME,
  AGENT_TEST_USERNAME,
  assertExistingAgentSeedUser,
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

type MemoryUser = { id?: string; email?: string; name?: string };
type MemoryAccount = {
  id?: string;
  userId?: string;
  providerId?: string;
  accountId?: string;
  password?: string | null;
};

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

function seedFixture() {
  const memory: {
    user: MemoryUser[];
    session: unknown[];
    account: MemoryAccount[];
    verification: unknown[];
  } = { user: [], session: [], account: [], verification: [] };
  const usernames = new Map<string, string | null>();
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
  const findExistingUser = async (email: string) => {
    const user = memory.user.find((row) => row.email === email);
    if (!user?.id) return null;
    return {
      id: user.id,
      username: usernames.get(user.id) ?? null,
      accounts: memory.account
        .filter((row) => row.userId === user.id && row.providerId)
        .map((row) => ({ providerId: String(row.providerId) })),
    };
  };
  const stored = () =>
    JSON.stringify({
      users: memory.user.map((row) => ({
        id: row.id,
        email: row.email,
        name: row.name,
        username: row.id ? usernames.get(row.id) : null,
      })),
      accounts: memory.account.map((row) => ({
        userId: row.userId,
        providerId: row.providerId,
        password: row.password,
      })),
      verifications: memory.verification.length,
    });

  return {
    memory,
    usernames,
    publicAuth,
    stored,
    input: {
      auth: seedAuth,
      email: EMAIL,
      name: AGENT_TEST_NAME,
      findExistingUser,
      userExists: async (id: string) =>
        memory.user.some((row) => row.id === id),
      clearResetToken: () => {
        resetToken = undefined;
      },
      readResetToken: () => resetToken,
    },
  };
}

describe('upsertAgentCredential', () => {
  it('creates a new email and re-seeds an existing agent user', async () => {
    const fixture = seedFixture();
    const createdId = await upsertAgentCredential({
      ...fixture.input,
      password: PASSWORD,
    });
    fixture.usernames.set(createdId, AGENT_TEST_USERNAME);

    const updatedId = await upsertAgentCredential({
      ...fixture.input,
      password: NEXT_PASSWORD,
    });

    expect(updatedId).toBe(createdId);
    await expect(
      fixture.publicAuth.api.signUpEmail({
        body: { name: AGENT_TEST_NAME, email: EMAIL, password: NEXT_PASSWORD },
      }),
    ).rejects.toMatchObject({
      body: { code: 'EMAIL_PASSWORD_SIGN_UP_DISABLED' },
    });
    await expect(
      fixture.publicAuth.api.signInEmail({
        body: { email: EMAIL, password: PASSWORD },
      }),
    ).rejects.toBeTruthy();
    const signedIn = await fixture.publicAuth.api.signInEmail({
      body: { email: EMAIL, password: NEXT_PASSWORD },
    });
    expect(signedIn.user.id).toBe(createdId);
  });

  it('refuses a non-agent user and a Google-linked agent without writing', async () => {
    const nonAgent = seedFixture();
    const nonAgentId = await upsertAgentCredential({
      ...nonAgent.input,
      password: PASSWORD,
    });
    nonAgent.usernames.set(nonAgentId, 'someone-else');
    const beforeNonAgent = nonAgent.stored();
    await expect(
      upsertAgentCredential({ ...nonAgent.input, password: NEXT_PASSWORD }),
    ).rejects.toThrow(/not agent-tester/);
    expect(nonAgent.stored()).toBe(beforeNonAgent);
    const stillOriginal = await nonAgent.publicAuth.api.signInEmail({
      body: { email: EMAIL, password: PASSWORD },
    });
    expect(stillOriginal.user.id).toBe(nonAgentId);

    const linked = seedFixture();
    const linkedId = await upsertAgentCredential({
      ...linked.input,
      password: PASSWORD,
    });
    linked.usernames.set(linkedId, AGENT_TEST_USERNAME);
    linked.memory.account.push({
      id: 'google-account',
      userId: linkedId,
      providerId: 'google',
      accountId: 'google-subject',
    });
    const beforeLinked = linked.stored();
    await expect(
      upsertAgentCredential({ ...linked.input, password: NEXT_PASSWORD }),
    ).rejects.toThrow(/linked Google account/);
    expect(linked.stored()).toBe(beforeLinked);
    const googleStillOriginal = await linked.publicAuth.api.signInEmail({
      body: { email: EMAIL, password: PASSWORD },
    });
    expect(googleStillOriginal.user.id).toBe(linkedId);
  });

  it('rejects takeover before any password reset', () => {
    expect(() =>
      assertExistingAgentSeedUser({
        id: 'user-1',
        username: 'other-person',
        accounts: [],
      }),
    ).toThrow(/not agent-tester/);
    expect(() =>
      assertExistingAgentSeedUser({
        id: 'user-1',
        username: AGENT_TEST_USERNAME,
        accounts: [{ providerId: 'google' }],
      }),
    ).toThrow(/linked Google account/);
    expect(() =>
      assertExistingAgentSeedUser({
        id: 'user-1',
        username: AGENT_TEST_USERNAME,
        accounts: [{ providerId: 'credential' }],
      }),
    ).not.toThrow();
  });

  it('rejects a missing email or a short password', () => {
    expect(() => readAgentEmail('not-an-email')).toThrow(/AGENT_TEST_EMAIL/);
    expect(() => readAgentPassword('short')).toThrow(/AGENT_TEST_PASSWORD/);
    expect(readAgentEmail(' Agent@Example.com ')).toBe('agent@example.com');
  });
});
