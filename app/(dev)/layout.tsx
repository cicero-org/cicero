import { notFound } from 'next/navigation';
import '../globals.css';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { bodyFontClassName, fontVariables } from '@/lib/fonts';
import { viewport } from '@/lib/viewport';

export { viewport };

export const dynamic = 'force-dynamic';

export default function DevLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className={bodyFontClassName}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
