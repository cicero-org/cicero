import Link from 'next/link';

const FOOTER_LINKS = [
  { href: '/learn', label: 'Learn' },
  { href: '/blog', label: 'Blog' },
  { href: '/about-us', label: 'About' },
  { href: '/login', label: 'Sign in' },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-border border-t">
      <div className="page-grid py-8">
        <div className="col-span-4 flex flex-col gap-4 md:col-span-8 md:flex-row md:items-center md:justify-between lg:col-span-12">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-body text-muted-foreground hover:text-foreground rounded-sm transition-[color] duration-100 ease"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <p className="text-body text-muted-foreground max-w-[48ch]">
            A simulation. Stats and ratings are live. Not real money.
          </p>
        </div>
      </div>
    </footer>
  );
}
