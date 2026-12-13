import Nav from '@/components/layout/nav';
import { SiteFooter } from '@/components/layout/site-footer';

export default function WithNavLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex flex-1 flex-col">
      <Nav />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
