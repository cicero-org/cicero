import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { NotFoundView } from '@/components/not-found-view';
import { bodyFontClassName, fontVariables } from '@/lib/fonts';
import { viewport } from '@/lib/viewport';

export { viewport };

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'That URL is not a page in Prospect Portfolio.',
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className={bodyFontClassName}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <main className="page flex min-h-dvh w-full flex-col">
            <header className="border-border sticky top-0 z-40 border-b bg-background/90 backdrop-blur-sm">
              <div className="page-grid h-14 items-center">
                <Link
                  href="/"
                  className="font-display text-foreground col-span-4 text-lg md:col-span-8 lg:col-span-12"
                >
                  Prospect Portfolio
                </Link>
              </div>
            </header>
            <NotFoundView />
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
