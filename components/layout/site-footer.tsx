const FOOTER_LINKS = [
  { href: 'https://x.com/cipotenoel', label: 'Contact' },
  { href: 'https://github.com/cicero-org/cicero', label: 'GitHub' },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-border border-t">
      <div className="page-grid py-8">
        <div className="col-span-4 flex flex-col gap-4 md:col-span-8 md:flex-row md:items-center md:justify-between lg:col-span-12">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-body text-muted-foreground hover:text-foreground rounded-sm transition-[color] duration-100 ease"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <p className="text-body text-muted-foreground max-w-[48ch]">
            Follow the players you believe in and watch Pulse Rating move.
          </p>
        </div>
      </div>
    </footer>
  );
}
