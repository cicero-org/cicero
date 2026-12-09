import { config } from 'dotenv';
import { evaluateAgentSeedGuards } from '../lib/agent-login';

config({ path: '.env.local' });

function redact(message: string): string {
  let out = message.replace(
    /postgres(?:ql)?:\/\/\S+/gi,
    'postgresql://[redacted]',
  );
  for (const secret of [
    process.env.AGENT_TEST_PASSWORD,
    process.env.DRIZZLE_DATABASE_URL,
    process.env.BETTER_AUTH_SECRET,
  ]) {
    if (secret && secret.length >= 4)
      out = out.split(secret).join('[redacted]');
  }
  return out;
}

async function main() {
  const decision = evaluateAgentSeedGuards(process.env);
  if (!decision.ok) {
    console.error(decision.reason);
    process.exit(1);
  }

  console.log(`Seeding agent user on ${decision.host}`);
  const { seedAgentUser } = await import('../lib/seed-agent-user');
  await seedAgentUser();
  console.log('Agent test user is ready');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Seed failed';
  console.error(redact(message));
  process.exit(1);
});
