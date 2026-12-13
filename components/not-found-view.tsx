import Link from 'next/link';
import { Button } from '@/components/ui/button';

export function NotFoundView() {
  return (
    <div className="flex flex-col items-start gap-4 py-16">
      <span className="eyebrow text-muted-foreground">404</span>
      <h1 className="font-display text-title text-foreground lg:text-display lg:leading-[1.05]">
        Page not found
      </h1>
      <p className="text-body text-muted-foreground max-w-[40ch]">
        That URL is not a page in Prospect Portfolio.
      </p>
      <Button asChild>
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
