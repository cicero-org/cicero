import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import '../globals.css';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ViewTransitions } from 'next-view-transitions';
import Nav from '@/components/layout/nav';
import { SiteFooter } from '@/components/layout/site-footer';
import { bodyFontClassName, fontVariables, robotoFont } from '@/lib/fonts';
import { Toaster } from '@/components/ui/toaster';
import { auth } from '@/lib/auth';
import { viewport } from '@/lib/viewport';

export { viewport };

export const metadata: Metadata = {
  title: 'Prospect Portfolio',
  description:
    'Prospect Portfolio is a web app for users to invest in their favorite NBA players potential. This works through a web interface that users can log into, browse/search different players and “Invest” into their current score. This ***score*** is defined through both the players performance through stats in game as well as the sentiment analysis of the players online reputation such as what people and analysts are posting about them online',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/login');
  // Completed users belong in the app; incomplete users stay here (and (main)
  // still redirects incomplete sessions back to /onboarding).
  if (session.user.onboarding_status) redirect('/dashboard');

  return (
    <ViewTransitions>
      <html
        lang="en"
        className={`${fontVariables} ${robotoFont.variable}`}
        suppressHydrationWarning
      >
        <body className={bodyFontClassName}>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <main className="page flex min-h-dvh w-full flex-col">
              <div className="flex flex-1 flex-col">
                <Nav />
                <div className="flex flex-1 flex-col">{children}</div>
                <SiteFooter />
              </div>
            </main>
            <Toaster />
          </ThemeProvider>
        </body>
      </html>
    </ViewTransitions>
  );
}
