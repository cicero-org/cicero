import type { Metadata } from 'next';
import '../../globals.css';
import { ThemeProvider } from '@/components/theme/theme-provider';
import Nav from '@/components/layout/nav';
import { ViewTransitions } from 'next-view-transitions';
import { AuthProvider } from '@/components/providers/auth-provider';
import { Toaster } from '@/components/ui/toaster';
import PublicNav from '@/components/layout/public-nav';

export const metadata: Metadata = {
  title: 'Prospect Portfolio',
  description:
    'Prospect Portfolio is a web app for users to invest in their favorite NBA players potential. This works through a web interface that users can log into, browse/search different players and “Invest” into their current score. This ***score*** is defined through both the players performance through stats in game as well as the sentiment analysis of the players online reputation such as what people and analysts are posting about them online',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <PublicNav />
      {children}
    </>
  );
}
