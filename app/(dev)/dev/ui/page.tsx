import { notFound } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const dynamic = 'force-dynamic';

const SWATCHES: { name: string; note: string }[] = [
  { name: 'background', note: 'Paper' },
  { name: 'foreground', note: 'Ink' },
  { name: 'card', note: 'Raised sheet' },
  { name: 'muted', note: 'Quiet fill' },
  { name: 'muted-foreground', note: 'Secondary text' },
  { name: 'border', note: 'Hairline' },
  { name: 'border-strong', note: 'Controls' },
  { name: 'primary', note: 'Pulse blue fill' },
  { name: 'primary-foreground', note: 'On primary' },
  { name: 'brand', note: 'Pulse blue' },
  { name: 'brand-text', note: 'Blue as text' },
  { name: 'ring', note: 'Focus' },
  { name: 'secondary', note: 'Secondary fill' },
  { name: 'accent', note: 'Hover wash' },
  { name: 'up', note: 'Gain' },
  { name: 'up-soft', note: 'Gain wash' },
  { name: 'down', note: 'Loss' },
  { name: 'down-soft', note: 'Loss wash' },
  { name: 'chart-1', note: 'PR line' },
  { name: 'chart-2', note: 'Series 2' },
  { name: 'chart-3', note: 'Series 3' },
  { name: 'chart-4', note: 'Series 4' },
  { name: 'chart-5', note: 'Series 5' },
  { name: 'highlight-bg', note: 'Selection' },
  { name: 'highlight-text', note: 'On selection' },
];

function Swatches() {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {SWATCHES.map((swatch) => (
        <div key={swatch.name}>
          <div
            className="mb-2 h-10 rounded-sm border border-border-strong"
            style={{ background: `var(--${swatch.name})` }}
          />
          <div className="font-mono text-xs">--{swatch.name}</div>
          <div className="text-xs text-muted-foreground">{swatch.note}</div>
        </div>
      ))}
    </div>
  );
}

function TypeScale() {
  return (
    <div className="flex flex-col">
      <div className="grid gap-3 border-b border-border py-4 md:grid-cols-[11rem_1fr] md:items-baseline">
        <div className="text-xs text-muted-foreground">
          Display
          <br />
          EB Garamond 500
          <br />
          52 / 54
        </div>
        <p className="font-display text-display">The next great prospect</p>
      </div>
      <div className="grid gap-3 border-b border-border py-4 md:grid-cols-[11rem_1fr] md:items-baseline">
        <div className="text-xs text-muted-foreground">
          Title
          <br />
          EB Garamond 500
          <br />
          30 / 34
        </div>
        <p className="font-display text-title">Player A, season report</p>
      </div>
      <div className="grid gap-3 border-b border-border py-4 md:grid-cols-[11rem_1fr] md:items-baseline">
        <div className="text-xs text-muted-foreground">
          Heading
          <br />
          EB Garamond 500 italic
          <br />
          20 / 26
        </div>
        <p className="font-display text-heading italic">Last ten games</p>
      </div>
      <div className="grid gap-3 border-b border-border py-4 md:grid-cols-[11rem_1fr] md:items-baseline">
        <div className="text-xs text-muted-foreground">
          Eyebrow
          <br />
          Geist 500
          <br />
          11 / 16
        </div>
        <p className="eyebrow text-foreground">Pulse Rating · 7 day</p>
      </div>
      <div className="grid gap-3 border-b border-border py-4 md:grid-cols-[11rem_1fr] md:items-baseline">
        <div className="text-xs text-muted-foreground">
          Body
          <br />
          Geist
          <br />
          14 / 22
        </div>
        <p className="max-w-[420px] text-body">
          Shooting is trending up over the last 10 games. Example copy, voice
          not decided.
        </p>
      </div>
      <div className="grid gap-3 py-4 md:grid-cols-[11rem_1fr] md:items-baseline">
        <div className="text-xs text-muted-foreground">
          Tabular numerals
          <br />
          Geist Mono
          <br />
          16 / 24
        </div>
        <div className="num text-num">
          <div className="grid grid-cols-2 gap-x-6 text-right">
            <span>84.2</span>
            <span>1,284.0</span>
          </div>
          <div className="grid grid-cols-2 gap-x-6 text-right">
            <span>101.7</span>
            <span>7.05</span>
          </div>
          <div className="grid grid-cols-2 gap-x-6 text-right">
            <span>9.9</span>
            <span>12.45</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Components() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button>Buy</Button>
        <Button variant="secondary">Sell</Button>
        <Button variant="outline">View report</Button>
        <Button variant="ghost">Compare</Button>
        <Button variant="destructive">Remove</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Badge>PR</Badge>
        <Badge variant="secondary">Guard</Badge>
        <Badge variant="outline">Example</Badge>
        <Badge variant="destructive">Loss</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="num inline-flex items-center gap-1 rounded-full bg-up-soft px-2.5 py-1 font-medium text-up">
          ▲ +2.4
        </span>
        <span className="num inline-flex items-center gap-1 rounded-full bg-down-soft px-2.5 py-1 font-medium text-down">
          ▼ −1.1
        </span>
        <span className="text-xs text-muted-foreground">
          Example change. Arrow and sign, never color alone.
        </span>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-title">
            Player A, season report
          </CardTitle>
          <CardDescription>Example data, not a real player.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-end justify-between gap-4">
          <p className="num text-5xl">84.2</p>
          <Button>Buy</Button>
        </CardContent>
      </Card>
    </div>
  );
}

function ThemeColumn({ label }: { label: string }) {
  return (
    <section className="bg-background text-foreground">
      <p className="eyebrow mb-6">{label}</p>
      <h2 className="mb-8 font-display text-title">Color tokens</h2>
      <Swatches />
      <h2 className="mt-12 mb-4 font-display text-title">Type scale</h2>
      <TypeScale />
      <h2 className="mt-12 mb-4 font-display text-title">Components</h2>
      <Components />
    </section>
  );
}

export default function UiGalleryPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <main className="page py-10">
      <p className="eyebrow">Paper &amp; Ink</p>
      <h1 className="mt-2 font-display text-display">UI gallery</h1>
      <p className="mt-3 max-w-[560px] text-body text-muted-foreground">
        Tokens, type, and the current Button, Badge, and Card. System theme is
        the default. The right column is the same sheet in dark.
      </p>

      <div className="mt-10 grid gap-12 lg:grid-cols-2">
        <ThemeColumn label="Light" />
        <div className="dark">
          <div className="bg-background p-6 text-foreground">
            <ThemeColumn label="Dark" />
          </div>
        </div>
      </div>

      <h2 className="mt-16 mb-4 font-display text-title">Layout grid</h2>
      <p className="mb-4 max-w-[560px] text-body text-muted-foreground">
        page-grid is 4 columns below md, 8 from md, and 12 from lg. Gutters
        are 16, 20, and 24.
      </p>
      <div className="page-grid">
        {Array.from({ length: 12 }, (_, index) => (
          <div
            key={index}
            className="num border border-border bg-muted py-3 text-center text-sm text-muted-foreground"
          >
            {index + 1}
          </div>
        ))}
      </div>
    </main>
  );
}
