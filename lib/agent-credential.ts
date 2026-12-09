import { APIError } from 'better-auth';

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

export const AGENT_TEST_NAME = 'Agent Tester';
export const AGENT_TEST_USERNAME = 'agent-tester';

export const AGENT_TEST_PROFILE = {
  username: AGENT_TEST_USERNAME,
  display_name: AGENT_TEST_NAME,
  onboarding_status: true,
  emailVerified: true,
  hometown: 'San Antonio',
  favorite_team: 'San Antonio Spurs',
  goat: 'Tim Duncan',
  age: 30,
  bio: 'Courtside agent test account. Local and staging only.',
} as const;

type CredentialAuth = {
  api: {
    signUpEmail: (input: {
      body: { name: string; email: string; password: string };
    }) => Promise<{ user: { id: string } }>;
    requestPasswordReset: (input: {
      body: { email: string };
    }) => Promise<unknown>;
    resetPassword: (input: {
      body: { newPassword: string; token: string };
    }) => Promise<unknown>;
  };
};

export function readAgentEmail(value: string | undefined): string {
  const email = value?.trim().toLowerCase() ?? '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('AGENT_TEST_EMAIL must be an email address');
  }
  return email;
}

export function readAgentPassword(value: string | undefined): string {
  if (
    !value ||
    value.length < MIN_PASSWORD_LENGTH ||
    value.length > MAX_PASSWORD_LENGTH
  ) {
    throw new Error(
      `AGENT_TEST_PASSWORD must be ${MIN_PASSWORD_LENGTH}-${MAX_PASSWORD_LENGTH} characters`,
    );
  }
  return value;
}

export type ExistingAgentSeedUser = {
  id: string;
  username: string | null;
  accounts: readonly { providerId: string }[];
};

export function assertExistingAgentSeedUser(user: ExistingAgentSeedUser): void {
  if (user.username !== AGENT_TEST_USERNAME) {
    throw new Error(
      `Refusing to seed: email belongs to a user that is not ${AGENT_TEST_USERNAME}`,
    );
  }
  if (user.accounts.some((account) => account.providerId === 'google')) {
    throw new Error('Refusing to seed: agent user has a linked Google account');
  }
}

export function isExistingUserError(error: unknown): boolean {
  if (!(error instanceof APIError)) return false;
  const code =
    error.body && typeof error.body === 'object' && 'code' in error.body
      ? String((error.body as { code?: unknown }).code)
      : '';
  return (
    code === 'USER_ALREADY_EXISTS' ||
    code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL'
  );
}

export async function upsertAgentCredential(input: {
  auth: CredentialAuth;
  email: string;
  password: string;
  name: string;
  findExistingUser: (email: string) => Promise<ExistingAgentSeedUser | null>;
  userExists: (id: string) => Promise<boolean>;
  clearResetToken: () => void;
  readResetToken: () => string | undefined;
}): Promise<string> {
  const existing = await input.findExistingUser(input.email);
  if (existing) {
    assertExistingAgentSeedUser(existing);
    await resetAgentPassword(input);
    return existing.id;
  }

  try {
    const created = await input.auth.api.signUpEmail({
      body: {
        name: input.name,
        email: input.email,
        password: input.password,
      },
    });
    if (created.user?.id && (await input.userExists(created.user.id))) {
      return created.user.id;
    }
  } catch (error) {
    if (!isExistingUserError(error)) throw error;
  }

  const raced = await input.findExistingUser(input.email);
  if (!raced) throw new Error('Agent user was not created');
  assertExistingAgentSeedUser(raced);
  await resetAgentPassword(input);
  return raced.id;
}

async function resetAgentPassword(input: {
  auth: CredentialAuth;
  email: string;
  password: string;
  clearResetToken: () => void;
  readResetToken: () => string | undefined;
}) {
  input.clearResetToken();
  await input.auth.api.requestPasswordReset({
    body: { email: input.email },
  });
  const token = input.readResetToken();
  if (!token) throw new Error('Could not reset the existing agent password');
  await input.auth.api.resetPassword({
    body: { newPassword: input.password, token },
  });
}
