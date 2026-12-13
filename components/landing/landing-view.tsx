import Link from 'next/link';
import type { Route } from 'next';
import { Button } from '@/components/ui/button';

const STEPS = [
  {
    n: '1',
    title: 'Pick players',
    body: 'Browse prospects and follow the ones you believe in.',
  },
  {
    n: '2',
    title: 'Read the rating',
    body: 'Pulse Rating is live from game stats. Sentiment and trading come next.',
  },
  {
    n: '3',
    title: 'Build a record',
    body: 'When trading ships, your portfolio becomes the scouting report.',
  },
] as const;

export type LandingSamplePlayer = {
  id: number;
  name: string;
  team: string;
  pr: number;
  change: number;
  sparkline: number[];
};

export function LandingView({ sample }: { sample: LandingSamplePlayer | null }) {
  return (
    <div className="flex flex-col gap-10 py-8 md:gap-12 md:py-10 lg:gap-16 lg:py-12">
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
            <p className="text-body text-muted-foreground mt-4 max-w-[40ch]">
              Live ratings from on-court stats. Sentiment, watchlists, and
              trading are coming.
            </p>
          </div>
          <div>
            <Button asChild size="lg">
              <Link href="/login">Sign in with Google</Link>
            </Button>
          </div>
        </div>

        <div className="col-span-4 md:col-span-8 lg:col-span-6">
          <SamplePrPreview sample={sample} />
        </div>
      </section>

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

      <section
        aria-label="Learn"
        className="page-grid border-border border-t pt-8"
      >
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">Learn</span>
          <h2 className="font-display text-title text-foreground mt-2 max-w-[28ch]">
            How Pulse Rating works today
          </h2>
          <p className="text-body text-muted-foreground mt-3 max-w-[36ch]">
            A short guide to live stats and ratings — and what is still coming.
          </p>
          <Button asChild variant="link" className="mt-3 px-0">
            <Link href="/learn">Read Learn</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}

function SamplePrPreview({ sample }: { sample: LandingSamplePlayer | null }) {
  if (!sample) {
    return (
      <div className="border-border bg-card flex h-full min-h-[220px] flex-col justify-center gap-2 rounded-xl border p-5 md:p-6">
        <span className="eyebrow text-muted-foreground">Pulse Rating</span>
        <p className="text-body text-muted-foreground">
          Live player ratings load here when scores are available.
        </p>
      </div>
    );
  }

  const href = `/players/${sample.id}` as Route;
  const up = sample.change > 0.0001;
  const down = sample.change < -0.0001;
  const changeClass = up ? 'text-up' : down ? 'text-down' : 'text-muted-foreground';
  const changeLabel = `${up ? '+' : ''}${sample.change.toFixed(1)}%`;

  return (
    <Link
      href={href}
      className="border-border bg-card flex h-full flex-col gap-5 rounded-xl border p-5 no-underline md:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="eyebrow text-muted-foreground">Live rating</span>
          <p className="font-display text-heading text-foreground mt-2">
            {sample.name}
          </p>
          <p className="text-body text-muted-foreground mt-0.5">{sample.team}</p>
        </div>
        <div className="text-right">
          <span className="eyebrow text-muted-foreground">Pulse Rating</span>
          <p className="num text-foreground mt-1 text-2xl leading-none">
            {sample.pr.toFixed(1)}
          </p>
          <p className={`num mt-1.5 text-sm ${changeClass}`}>
            <span aria-hidden="true">{up ? '▲ ' : down ? '▼ ' : ''}</span>
            {changeLabel}
          </p>
        </div>
      </div>

      <div
        className="border-border bg-muted/40 relative min-h-[140px] flex-1 overflow-hidden rounded-md border"
        role="img"
        aria-label={`${sample.name} Pulse Rating sparkline`}
      >
        <LandingSparkline values={sample.sparkline} trend={sample.change} />
        <div className="border-border absolute inset-x-0 bottom-0 flex justify-between border-t px-3 py-1.5">
          <span className="eyebrow text-muted-foreground">Recent</span>
          <span className="eyebrow text-muted-foreground">Open player</span>
        </div>
      </div>
    </Link>
  );
}

function LandingSparkline({
  values,
  trend,
}: {
  values: number[];
  trend: number;
}) {
  if (values.length < 2) {
    return (
      <p className="text-body text-muted-foreground flex h-full items-center justify-center px-4 text-center text-sm">
        Rating history appears as more games land.
      </p>
    );
  }

  const width = 320;
  const height = 140;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const d = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - 18 - ((v - min) / span) * (height - 36);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const stroke =
    trend > 0.0001
      ? 'var(--up)'
      : trend < -0.0001
        ? 'var(--down)'
        : 'var(--chart-1)';

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="absolute inset-0 size-full"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
