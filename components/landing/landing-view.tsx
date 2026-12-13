import Link from 'next/link';
import { Button } from '@/components/ui/button';

const STEPS = [
  {
    n: '1',
    title: 'Pick players',
    body: 'Browse prospects and follow the ones you believe in.',
  },
  {
    n: '2',
    title: 'Buy and sell',
    body: 'Trade on Pulse Rating — stats plus what the market is saying.',
  },
  {
    n: '3',
    title: 'Build a record',
    body: 'Prove your eye for talent. Your portfolio is your scouting report.',
  },
] as const;

/** Static sample for the landing preview — not live market data. */
const SAMPLE = {
  name: 'Amen Thompson',
  team: 'HOU',
  pr: '78.4',
  change: '+2.4',
} as const;

export function LandingView() {
  return (
    <div className="flex flex-col gap-10 py-8 md:gap-12 md:py-10 lg:gap-16 lg:py-12">
      {/* Hero (6) + Sample PR preview (6) on desktop; stacked full-width below */}
      <section
        aria-label="Hero"
        className="page-grid items-stretch gap-y-8 md:gap-y-10"
      >
        <div className="col-span-4 flex flex-col justify-center gap-5 md:col-span-8 lg:col-span-6">
          <div className="max-w-[36ch]">
            <h1 className="font-display text-display text-foreground tracking-[-0.01em]">
              Prospect
              <br />
              Portfolio
            </h1>
            <p className="text-body text-muted-foreground mt-4 md:text-heading md:font-display md:italic md:text-foreground">
              You think they&apos;re the next big thing?
              <br />
              Prove it.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/login">Sign in with Google</Link>
            </Button>
            <Button asChild variant="link" size="lg">
              <a href="#how-it-works">See how it works</a>
            </Button>
          </div>
        </div>

        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <SamplePrPreview />
        </div>
      </section>

      {/* How it works — full width; 3 steps side-by-side from md up */}
      <section
        id="how-it-works"
        aria-label="How it works"
        className="page-grid scroll-mt-20 gap-y-6"
      >
        <div className="border-border col-span-4 border-t pt-8 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">How it works</span>
          <h2 className="font-display text-title text-foreground mt-2">
            Three steps to a track record
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-5 lg:gap-6">
            {STEPS.map((step) => (
              <div
                key={step.n}
                className="border-border border-t pt-4 md:border-t-0 md:pt-0"
              >
                <span
                  className="num text-muted-foreground text-num"
                  aria-hidden="true"
                >
                  {step.n}
                </span>
                <h3 className="font-display text-heading text-foreground mt-2 italic">
                  {step.title}
                </h3>
                <p className="text-body text-muted-foreground mt-2 max-w-[36ch]">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Learn teaser (6/4/4) + Final CTA (6/4/4) */}
      <section
        aria-label="Next steps"
        className="page-grid gap-y-8 border-border border-t pt-8 md:gap-y-10"
      >
        <div className="col-span-4 md:col-span-4 lg:col-span-6">
          <span className="eyebrow text-muted-foreground">Learn</span>
          <h2 className="font-display text-title text-foreground mt-2 max-w-[28ch]">
            How Pulse Rating and the market work
          </h2>
          <p className="text-body text-muted-foreground mt-3 max-w-[36ch]">
            A short guide to PR, buying and selling, and how prices move.
          </p>
          <Button asChild variant="link" className="mt-3 px-0">
            <Link href="/learn">Read Learn</Link>
          </Button>
        </div>

        <div className="border-border bg-card col-span-4 rounded-xl border p-6 md:col-span-4 lg:col-span-6">
          <h2 className="font-display text-title text-foreground">
            Ready to prove it?
          </h2>
          <p className="text-body text-muted-foreground mt-2 max-w-[36ch]">
            Sign in with Google and start building your portfolio.
          </p>
          <Button asChild size="lg" className="mt-5">
            <Link href="/login">Sign in with Google</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

function SamplePrPreview() {
  return (
    <div className="border-border bg-card flex h-full flex-col gap-5 rounded-xl border p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="eyebrow text-muted-foreground">Sample preview</span>
          <p className="font-display text-heading text-foreground mt-2">
            {SAMPLE.name}
          </p>
          <p className="text-body text-muted-foreground mt-0.5">{SAMPLE.team}</p>
        </div>
        <div className="text-right">
          <span className="eyebrow text-muted-foreground">Pulse Rating</span>
          <p className="num text-foreground mt-1 text-2xl leading-none">
            {SAMPLE.pr}
          </p>
          <p className="num text-up mt-1.5 text-sm">
            <span aria-hidden="true">▲ </span>
            {SAMPLE.change}
          </p>
        </div>
      </div>

      <div
        className="border-border bg-muted/40 relative min-h-[140px] flex-1 overflow-hidden rounded-md border"
        role="img"
        aria-label="Sample Pulse Rating chart placeholder"
      >
        <svg
          viewBox="0 0 320 140"
          className="text-chart-1 absolute inset-0 size-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 100 C40 95, 60 110, 90 85 S140 40, 170 55 S220 90, 250 48 S290 30, 320 42"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="border-border absolute inset-x-0 bottom-0 flex justify-between border-t px-3 py-1.5">
          <span className="eyebrow text-muted-foreground">30D</span>
          <span className="eyebrow text-muted-foreground">Chart placeholder</span>
        </div>
      </div>
    </div>
  );
}
