import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import '../globals.css';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ViewTransitions } from 'next-view-transitions';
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
            <main className="container flex min-h-dvh w-full max-w-7xl flex-col items-center px-[max(1rem,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))] pt-16 pb-[max(2rem,env(safe-area-inset-bottom,0px))] lg:px-[max(2rem,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))]">
              {children}
            </main>
            <Toaster />
          </ThemeProvider>
        </body>
      </html>
    </ViewTransitions>
  );
}
