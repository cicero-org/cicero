import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import '../globals.css';
import { ThemeProvider } from '@/components/theme/theme-provider';
import Nav from '@/components/layout/nav';
import { bodyFontClassName, fontVariables } from '@/lib/fonts';
import QueryProvider from '@/components/providers/QueryProvider';
import { Toaster } from '@/components/ui/sonner';
import { auth } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Cicero - Development',
  description:
    'Cicero is a web app for users to invest in their favorite NBA players potential. This works through a web interface that users can log into, browse/search different players and “Invest” into their current score. This ***score*** is defined through both the players performance through stats in game as well as the sentiment analysis of the players online reputation such as what people and analysts are posting about them online',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/login');
  if (!session.user.onboarding_status) redirect('/onboarding');

  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className={bodyFontClassName}>
        <QueryProvider>
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <main className="page flex h-fit w-full flex-col md:h-screen">
              <Nav />
              {children}
            </main>
            <Toaster />
          </ThemeProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
