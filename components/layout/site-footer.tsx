import Link from 'next/link';

const FOOTER_LINKS = [
  { href: '/learn', label: 'Learn' },
  { href: '/blog', label: 'Blog' },
  { href: '/about-us', label: 'About' },
  { href: '/login', label: 'Sign in' },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-border mt-16 border-t">
      <div className="page-grid py-8">
        <div className="col-span-4 flex flex-col gap-4 md:col-span-8 lg:col-span-12">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <Link
              href="/"
              className="font-display text-heading text-foreground rounded-sm tracking-[-0.005em]"
            >
              Prospect Portfolio
            </Link>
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
          </div>
          <p className="text-body text-muted-foreground max-w-[48ch]">
            A simulation. Stats and ratings are live. Not real money.
          </p>
        </div>
      </div>
    </footer>
  );
}
