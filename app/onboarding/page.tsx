import OnboardingForm from '@/app/onboarding/components/onboarding-form';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function Onboarding() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/login');

  return (
    <div className="flex flex-1 flex-col justify-center py-10 md:py-16">
      <div className="page-grid w-full">
        <section
          aria-label="Onboarding"
          className="border-border bg-card col-span-4 rounded-xl border p-6 md:col-span-6 md:col-start-2 md:p-8 lg:col-span-6 lg:col-start-4"
        >
          <p className="eyebrow text-muted-foreground">Onboarding</p>
          <h1 className="font-display text-title text-foreground mt-1">
            Welcome to Prospect Portfolio
          </h1>
          <p className="text-body text-muted-foreground mt-2 max-w-[40ch]">
            Just a few more things to get you set up. You can change all of this
            later.
          </p>
          <div className="mt-6">
            <OnboardingForm
              userId={session.user.id}
              defaultPicture={session.user.image?.replace(/=s\d+-c/, '=s400-c')}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
