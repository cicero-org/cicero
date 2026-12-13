import { OAuthLogin } from '@/components/auth/oauth-login';

export default function Login() {
  return (
    <div className="flex flex-1 flex-col justify-center py-10 md:py-16">
      <div className="page-grid w-full">
        <section
          aria-label="Sign in"
          className="border-border bg-card col-span-4 rounded-xl border p-6 md:col-span-6 md:col-start-2 md:p-8 lg:col-span-6 lg:col-start-4"
        >
          <h1 className="font-display text-title text-foreground">Sign in</h1>
          <p className="text-body text-muted-foreground mt-2 max-w-[36ch]">
            Sign in with Google to get started. New users choose a username
            next.
          </p>
          <div className="mt-6">
            <OAuthLogin />
          </div>
          <p className="text-body text-muted-foreground mt-6 max-w-[40ch]">
            By continuing you agree to the{' '}
            <a
              href="#terms"
              className="text-brand-text underline-offset-4 hover:underline"
            >
              Terms
            </a>{' '}
            and{' '}
            <a
              href="#privacy"
              className="text-brand-text underline-offset-4 hover:underline"
            >
              Privacy
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
