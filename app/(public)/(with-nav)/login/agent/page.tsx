import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AgentLoginForm } from '@/components/auth/agent-login-form';
import { isAgentLoginEnabled } from '@/lib/agent-login';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Agent sign-in',
  robots: {
    index: false,
    follow: false,
  },
};

// The flag is read from the environment of the running server, not the build.
export const dynamic = 'force-dynamic';

export default function AgentLoginPage() {
  if (!isAgentLoginEnabled()) notFound();

  return (
    <div className="flex w-full grow items-center justify-center self-center text-left">
      <Card className="w-full md:w-1/2 lg:w-4/12">
        <CardHeader>
          <CardTitle className="font-display text-2xl">Agent sign-in</CardTitle>
          <CardDescription>
            Email and password for the dev test account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AgentLoginForm />
        </CardContent>
      </Card>
    </div>
  );
}
