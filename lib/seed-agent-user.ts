import { eq } from 'drizzle-orm';
import { createAuth } from '@/lib/auth';
import {
  AGENT_TEST_PROFILE,
  readAgentEmail,
  readAgentPassword,
  upsertAgentCredential,
} from '@/lib/agent-credential';
import { db } from '@/server/db';
import { users } from '@/server/db/schema/users';

export async function seedAgentUser(): Promise<void> {
  const email = readAgentEmail(process.env.AGENT_TEST_EMAIL);
  const password = readAgentPassword(process.env.AGENT_TEST_PASSWORD);
  if (!process.env.BETTER_AUTH_SECRET) {
    throw new Error('BETTER_AUTH_SECRET is not set');
  }

  let resetToken: string | undefined;
  const seedAuth = createAuth({
    enabled: true,
    disableSignUp: false,
    autoSignIn: false,
    sendResetPassword: async ({ token }) => {
      resetToken = token;
    },
  });

  const userId = await upsertAgentCredential({
    auth: seedAuth,
    email,
    password,
    name: AGENT_TEST_PROFILE.display_name,
    findUserIdByEmail: findUserIdByEmail,
    userExists: userExists,
    clearResetToken: () => {
      resetToken = undefined;
    },
    readResetToken: () => resetToken,
  });

  await applyAgentProfile(userId);
}

async function findUserIdByEmail(email: string): Promise<string | null> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return rows[0]?.id ?? null;
}

async function userExists(id: string): Promise<boolean> {
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return rows.length > 0;
}

async function applyAgentProfile(userId: string) {
  const taken = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, AGENT_TEST_PROFILE.username))
    .limit(1);
  if (taken[0] && taken[0].id !== userId) {
    throw new Error(
      `Username ${AGENT_TEST_PROFILE.username} belongs to a different user`,
    );
  }

  await db
    .update(users)
    .set({
      username: AGENT_TEST_PROFILE.username,
      display_name: AGENT_TEST_PROFILE.display_name,
      onboarding_status: AGENT_TEST_PROFILE.onboarding_status,
      emailVerified: AGENT_TEST_PROFILE.emailVerified,
      hometown: AGENT_TEST_PROFILE.hometown,
      favorite_team: AGENT_TEST_PROFILE.favorite_team,
      goat: AGENT_TEST_PROFILE.goat,
      age: AGENT_TEST_PROFILE.age,
      bio: AGENT_TEST_PROFILE.bio,
    })
    .where(eq(users.id, userId));
}
