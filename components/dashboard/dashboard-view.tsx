'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  chartAxisTick,
  type ChartConfig,
} from '@/components/ui/chart';
import { ChangePill } from '@/components/dashboard/change-pill';
import {
  TIME_RANGES,
  formatCurrency,
  formatSignedCurrency,
  formatSignedPercent,
  type HoldingRow,
  type PlayerQuote,
  type TimeRange,
} from '@/lib/dashboard-math';
import type { DashboardData } from '@/lib/data/dashboard';
import { cn } from '@/lib/utils';

const valueChartConfig = {
  value: {
    label: 'Portfolio value',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig;

type DashboardViewProps = {
  data: DashboardData;
  isPreview?: boolean;
};

export function DashboardView({ data, isPreview = false }: DashboardViewProps) {
  const [range, setRange] = useState<TimeRange>('1M');
  const hasHoldings = data.holdings.length > 0;

  return (
    <div className="flex flex-col gap-6 py-6 md:gap-8 md:py-8">
      {isPreview ? (
        <div className="border-border bg-muted text-muted-foreground flex items-center justify-between gap-4 rounded-md border px-4 py-2 text-xs">
          <span>Dev preview: simulated holdings state</span>
          <Link
            href="/dashboard"
            className="text-brand-text hover:underline"
          >
            View empty state
          </Link>
        </div>
      ) : null}

      {hasHoldings ? (
        <HoldingsDashboard data={data} range={range} onRangeChange={setRange} />
      ) : (
        <EmptyDashboard data={data} range={range} />
      )}
    </div>
  );
}

function RangeFilter({
  value,
  onChange,
  disabled = false,
}: {
  value: TimeRange;
  onChange?: (next: TimeRange) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Chart range"
      className="inline-flex items-center gap-1"
    >
      {TIME_RANGES.map((r) => {
        const active = r === value && !disabled;
        return (
          <button
            key={r}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange?.(r)}
            className={cn(
              'num h-8 rounded-sm border px-2.5 text-xs font-medium transition-[background-color,color,border-color] duration-100 ease',
              active
                ? 'border-foreground bg-foreground text-background'
                : 'border-border text-muted-foreground hover:border-border-strong hover:text-foreground',
              disabled && 'pointer-events-none opacity-50',
            )}
          >
            {r}
          </button>
        );
      })}
    </div>
  );
}

function HoldingsDashboard({
  data,
  range,
  onRangeChange,
}: {
  data: DashboardData;
  range: TimeRange;
  onRangeChange: (next: TimeRange) => void;
}) {
  const series = data.seriesByRange[range] ?? [];

  return (
    <>
      {/* Top band: 4 + 8 on desktop, 8 + 8 on tablet, 4 + 4 on mobile */}
      <section aria-label="Portfolio summary" className="page-grid gap-y-6 md:gap-y-8">
        <div className="border-border bg-card col-span-4 flex flex-col justify-between gap-6 rounded-md border p-5 md:col-span-8 lg:col-span-4 lg:p-6">
          <div className="flex flex-col gap-2">
            <span className="eyebrow text-muted-foreground">Portfolio value</span>
            <p className="num text-foreground text-4xl tracking-tight lg:text-5xl">
              {formatCurrency(data.totalValue)}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <ChangePill
                value={data.dayChangePct}
                label={`${formatSignedCurrency(data.dayChange)} (${formatSignedPercent(data.dayChangePct)})`}
              />
              <span className="text-muted-foreground text-xs">Today</span>
            </div>
          </div>

          <div className="border-border border-t pt-4">
            <RangeFilter value={range} onChange={onRangeChange} />
          </div>
        </div>

        <div className="border-border bg-card col-span-4 flex flex-col gap-4 rounded-md border p-5 md:col-span-8 lg:col-span-8 lg:p-6">
          <div className="flex items-baseline justify-between gap-4">
            <span className="eyebrow text-muted-foreground">Value chart</span>
            <span className="num text-muted-foreground text-xs">
              Range · {range}
            </span>
          </div>

          {series.length === 0 ? (
            <p className="text-body text-muted-foreground flex h-52 items-center md:h-56">
              Portfolio history appears once holdings have real quotes — we
              don&apos;t invent a curve.
            </p>
          ) : (
          <ChartContainer
            config={valueChartConfig}
            className="h-52 w-full md:h-56"
          >
            <LineChart
              data={series}
              margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="2 2"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tick={chartAxisTick}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                width={56}
                tick={chartAxisTick}
                tickFormatter={(v: number) => `$${Math.round(v)}`}
                domain={['auto', 'auto']}
              />
              <ChartTooltip
                cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }}
                content={
                  <ChartTooltipContent
                    formatter={(val) => (
                      <span className="num font-medium">
                        {formatCurrency(Number(val))}
                      </span>
                    )}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="var(--color-value)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: 'var(--color-value)' }}
              />
            </LineChart>
          </ChartContainer>
          )}
        </div>
      </section>

      {/* Lower band: Holdings (8) beside Top performers (4) over Picks (4); tablet stacks Holdings (8) then Top (4) beside Picks (4) */}
      <section aria-label="Holdings and recommendations" className="page-grid gap-y-6 md:gap-y-8">
        <div className="border-border bg-card col-span-4 flex flex-col rounded-md border p-5 md:col-span-8 lg:col-span-8 lg:p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4">
            <h2 className="font-display text-heading">Holdings</h2>
            <span className="num text-muted-foreground text-xs">
              {data.holdings.length} {data.holdings.length === 1 ? 'player' : 'players'}
            </span>
          </div>

          <HoldingsTable rows={data.holdings} />
        </div>

        <div className="col-span-4 grid grid-cols-1 gap-6 md:col-span-8 md:grid-cols-2 md:gap-5 lg:col-span-4 lg:grid-cols-1 lg:gap-6">
          <PlayerListCard
            eyebrow="Top performers"
            title="Your biggest movers"
            players={data.topPerformers}
            emptyMessage="Movers appear once your holdings have price history."
          />
          <PlayerListCard
            eyebrow="Picks for you"
            title="Suggested next"
            players={data.picks}
            emptyMessage="Explore the roster to find players to add."
            footerHref="/explore"
            footerLabel="Browse all players"
          />
        </div>
      </section>
    </>
  );
}

function EmptyDashboard({
  data,
  range,
}: {
  data: DashboardData;
  range: TimeRange;
}) {
  return (
    <>
      {/* Top band: Portfolio value $0 (4) beside Build your first portfolio (8) */}
      <section aria-label="Portfolio summary" className="page-grid gap-y-6 md:gap-y-8">
        <div className="border-border bg-card col-span-4 flex flex-col justify-between gap-6 rounded-md border p-5 md:col-span-8 lg:col-span-4 lg:p-6">
          <div className="flex flex-col gap-2">
            <span className="eyebrow text-muted-foreground">Portfolio value</span>
            <p className="num text-foreground text-4xl tracking-tight lg:text-5xl">
              {formatCurrency(0)}
            </p>
            <p className="text-body text-muted-foreground">
              No holdings yet. Pick your first players to start tracking return.
            </p>
          </div>

          <div className="border-border border-t pt-4">
            <RangeFilter value={range} disabled />
          </div>
        </div>

        <div className="border-border bg-card col-span-4 flex flex-col justify-between gap-6 rounded-md border p-5 md:col-span-8 lg:col-span-8 lg:p-6">
          <div className="flex flex-col gap-2">
            <span className="eyebrow text-muted-foreground">Getting started</span>
            <h1 className="font-display text-title text-foreground">
              Build your first portfolio
            </h1>
            <p className="text-body text-muted-foreground max-w-prose">
              Follow NBA players whose Pulse Rating you expect to climb. Stats
              and ratings are live; sentiment, watchlists, and trading are
              coming.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild>
              <Link href="/explore">Choose your first players</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/learn">How PR Score works</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Lower band: Enlarged Picks for you (8) beside market-wide Top performers (4); tablet & mobile stack full width */}
      <section aria-label="Discover players" className="page-grid gap-y-6 md:gap-y-8">
        <div className="border-border bg-card col-span-4 flex flex-col rounded-md border p-5 md:col-span-8 lg:col-span-8 lg:p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4">
            <div>
              <span className="eyebrow text-muted-foreground">Picks for you</span>
              <h2 className="font-display text-heading mt-1">
                Players to watch next
              </h2>
            </div>
            <Link
              href="/explore"
              className="text-body text-brand-text hover:underline"
            >
              View all
            </Link>
          </div>

          <EnlargedPicksTable players={data.picks} />
        </div>

        <div className="col-span-4 md:col-span-8 lg:col-span-4">
          <PlayerListCard
            eyebrow="Top performers"
            title="Market-wide movers"
            players={data.topPerformers}
            emptyMessage="Market movers will show up once scores refresh."
          />
        </div>
      </section>
    </>
  );
}

function HoldingsTable({ rows }: { rows: HoldingRow[] }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-border border-b">
            <th className="eyebrow text-muted-foreground py-2.5 pr-3 font-medium">
              Player
            </th>
            <th className="eyebrow text-muted-foreground px-3 py-2.5 text-right font-medium">
              Value
            </th>
            <th className="eyebrow text-muted-foreground hidden px-3 py-2.5 text-right font-medium md:table-cell">
              Weight
            </th>
            <th className="eyebrow text-muted-foreground hidden px-3 py-2.5 text-right font-medium md:table-cell">
              Return
            </th>
            <th className="eyebrow text-muted-foreground py-2.5 pl-3 text-right font-medium">
              <span className="md:hidden">Change</span>
              <span className="hidden md:inline">Trend</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.playerId}
              className="border-border hover:bg-secondary/60 border-b transition-[background-color] duration-100 ease last:border-b-0"
            >
              <td className="py-3 pr-3">
                <Link
                  href={`/players/${row.playerId}`}
                  className="flex flex-col"
                >
                  <span className="text-body text-foreground font-medium">
                    <span className="md:hidden">{row.shortName}</span>
                    <span className="hidden md:inline">{row.name}</span>
                  </span>
                  <span className="num text-muted-foreground text-xs">
                    {row.team} · {row.currentPr.toFixed(1)} PR
                  </span>
                </Link>
              </td>
              <td className="num text-body text-foreground px-3 py-3 text-right">
                {formatCurrency(row.value)}
              </td>
              <td className="num text-body text-muted-foreground hidden px-3 py-3 text-right md:table-cell">
                {row.sharePct.toFixed(1)}%
              </td>
              <td className="num text-body text-foreground hidden px-3 py-3 text-right md:table-cell">
                {formatSignedCurrency(row.totalReturn)}
              </td>
              <td className="py-3 pl-3 text-right">
                <ChangePill value={row.dayChangePct} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EnlargedPicksTable({ players }: { players: PlayerQuote[] }) {
  if (players.length === 0) {
    return (
      <p className="text-body text-muted-foreground py-6">
        No active player scores found yet. Check{' '}
        <Link href="/explore" className="text-brand-text hover:underline">
          Explore
        </Link>{' '}
        to browse the full roster.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-border border-b">
            <th className="eyebrow text-muted-foreground py-2.5 pr-3 font-medium">
              Player
            </th>
            <th className="eyebrow text-muted-foreground hidden px-3 py-2.5 font-medium sm:table-cell">
              Pos
            </th>
            <th className="eyebrow text-muted-foreground px-3 py-2.5 text-right font-medium">
              PR
            </th>
            <th className="eyebrow text-muted-foreground py-2.5 pl-3 text-right font-medium">
              Change
            </th>
          </tr>
        </thead>
        <tbody>
          {players.map((player) => (
            <tr
              key={player.id}
              className="border-border hover:bg-secondary/60 border-b transition-[background-color] duration-100 ease last:border-b-0"
            >
              <td className="py-3 pr-3">
                <Link
                  href={`/players/${player.id}`}
                  className="flex flex-col"
                >
                  <span className="text-body text-foreground font-medium">
                    <span className="sm:hidden">{player.shortName}</span>
                    <span className="hidden sm:inline">{player.name}</span>
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {player.team}
                  </span>
                </Link>
              </td>
              <td className="text-body text-muted-foreground hidden px-3 py-3 sm:table-cell">
                {player.position}
              </td>
              <td className="num text-body text-foreground px-3 py-3 text-right">
                {player.pr.toFixed(1)}
              </td>
              <td className="py-3 pl-3 text-right">
                <ChangePill value={player.changePct} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PlayerListCard({
  eyebrow,
  title,
  players,
  emptyMessage,
  footerHref,
  footerLabel,
}: {
  eyebrow: string;
  title: string;
  players: PlayerQuote[];
  emptyMessage: string;
  footerHref?: '/explore';
  footerLabel?: string;
}) {
  return (
    <div className="border-border bg-card flex h-full flex-col justify-between rounded-md border p-5 lg:p-6">
      <div>
        <span className="eyebrow text-muted-foreground">{eyebrow}</span>
        <h2 className="font-display text-heading mt-1 mb-3">{title}</h2>

        {players.length === 0 ? (
          <p className="text-body text-muted-foreground py-2">{emptyMessage}</p>
        ) : (
          <ul className="divide-border divide-y">
            {players.map((player) => (
              <li key={player.id}>
                <Link
                  href={`/players/${player.id}`}
                  className="hover:bg-secondary/60 -mx-2 flex items-center justify-between gap-3 rounded-sm px-2 py-2.5 transition-[background-color] duration-100 ease"
                >
                  <div className="min-w-0">
                    <p className="text-body text-foreground truncate font-medium">
                      {player.shortName}
                    </p>
                    <p className="num text-muted-foreground text-xs">
                      {player.team} · {player.pr.toFixed(1)} PR
                    </p>
                  </div>
                  <ChangePill value={player.changePct} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {footerHref && footerLabel ? (
        <div className="border-border mt-4 border-t pt-3">
          <Link
            href={footerHref}
            className="text-body text-brand-text hover:underline"
          >
            {footerLabel}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
