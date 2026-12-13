import type { Route } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ChangePill } from '@/components/dashboard/change-pill';
import {
  compositeOutput,
  EXPLORE_CATEGORY_META,
  type ExploreCategory,
  type ExplorePlayer,
} from '@/lib/explore-math';
import { cn } from '@/lib/utils';

const CATEGORY_TABS: { slug: ExploreCategory; label: string }[] = [
  { slug: 'trending-up', label: 'Trending up' },
  { slug: 'falling', label: 'Falling' },
  { slug: 'underrated', label: 'Underrated' },
];

export function ExploreCategoryView({
  category,
  players,
}: {
  category: ExploreCategory;
  players: ExplorePlayer[];
}) {
  const meta = EXPLORE_CATEGORY_META[category];
  const isUnderrated = category === 'underrated';

  return (
    <div className="flex flex-col gap-6 py-6 md:gap-8 md:py-8">
      {/* Header + rationale card (4 / 8 / 12) */}
      <section aria-label={meta.title} className="page-grid">
        <div className="border-border bg-card col-span-4 flex flex-col gap-4 rounded-md border p-5 md:col-span-8 lg:col-span-12 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/explore"
              className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-xs font-medium transition-[color] duration-100 ease"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to Explore
            </Link>

            <nav
              aria-label="Explore categories"
              className="inline-flex flex-wrap items-center gap-1"
            >
              {CATEGORY_TABS.map((tab) => {
                const active = tab.slug === category;
                return (
                  <Link
                    key={tab.slug}
                    href={`/explore/${tab.slug}` as Route}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-[background-color,color,border-color] duration-100 ease md:rounded-sm',
                      active
                        ? 'border-foreground bg-foreground text-background'
                        : 'border-border text-muted-foreground hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-eyebrow text-muted-foreground">
              {meta.eyebrow}
            </span>
            <h1 className="font-display text-title text-foreground">
              {meta.title}
            </h1>
            <p className="text-body text-muted-foreground max-w-2xl">
              {meta.rationale}
            </p>
            <p className="text-muted-foreground border-border border-t pt-3 text-xs">
              <span className="text-foreground font-medium">How it ranks:</span>{' '}
              {meta.criteria}
            </p>
          </div>
        </div>
      </section>

      {/* Top 50 category table (4 / 8 / 12) */}
      <section aria-label={`${meta.title} list`} className="page-grid">
        <div className="border-border bg-card col-span-4 flex flex-col rounded-md border p-5 md:col-span-8 lg:col-span-12 lg:p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4">
            <h2 className="font-display text-heading">
              Top {players.length} prospects
            </h2>
            <span className="num text-muted-foreground text-xs">
              {players.length} {players.length === 1 ? 'player' : 'players'}
            </span>
          </div>

          {players.length === 0 ? (
            <p className="text-body text-muted-foreground py-6">
              {category === 'trending-up'
                ? 'No players are up over the last week.'
                : category === 'falling'
                  ? 'No players are down over the last week.'
                  : 'Scores will appear after the next refresh.'}
            </p>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-border border-b">
                    <th className="eyebrow text-muted-foreground hidden w-12 py-2.5 pr-3 font-medium md:table-cell">
                      #
                    </th>
                    <th className="eyebrow text-muted-foreground py-2.5 pr-3 font-medium">
                      Player
                    </th>
                    <th className="eyebrow text-muted-foreground hidden px-3 py-2.5 font-medium md:table-cell">
                      Team
                    </th>
                    <th className="eyebrow text-muted-foreground px-3 py-2.5 text-right font-medium">
                      PR
                    </th>
                    {isUnderrated ? (
                      <th className="eyebrow text-muted-foreground py-2.5 pl-3 text-right font-medium md:px-3">
                        PRA
                      </th>
                    ) : null}
                    <th
                      className={cn(
                        'eyebrow text-muted-foreground py-2.5 pl-3 text-right font-medium lg:px-3',
                        isUnderrated && 'hidden md:table-cell',
                      )}
                    >
                      ~7D
                    </th>
                    <th className="eyebrow text-muted-foreground hidden px-3 py-2.5 text-right font-medium lg:table-cell">
                      Trend
                    </th>
                    <th className="eyebrow text-muted-foreground hidden py-2.5 pl-3 text-right font-medium lg:table-cell">
                      Stats
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {players.map((player, index) => (
                    <tr
                      key={player.id}
                      className="hover:bg-secondary/60 transition-[background-color] duration-100 ease"
                    >
                      <td className="num text-muted-foreground hidden py-3 pr-3 text-xs md:table-cell">
                        {index + 1}
                      </td>
                      <td className="py-3 pr-3">
                        <Link
                          href={`/players/${player.id}`}
                          className="group flex flex-col"
                        >
                          <span className="text-body text-foreground group-hover:text-brand-text font-medium transition-[color] duration-100 ease">
                            {player.name}
                          </span>
                          <span className="text-muted-foreground text-xs md:hidden">
                            {player.team} · {player.position}
                          </span>
                        </Link>
                      </td>
                      <td className="text-body text-muted-foreground hidden px-3 py-3 md:table-cell">
                        {player.team}
                      </td>
                      <td className="num text-body text-foreground px-3 py-3 text-right font-medium">
                        {player.pr.toFixed(1)}
                      </td>
                      {isUnderrated ? (
                        <td className="num py-3 pl-3 text-right md:px-3">
                          <span className="bg-secondary text-foreground inline-block rounded-sm px-2 py-0.5 text-xs font-medium">
                            {compositeOutput(player).toFixed(1)} PRA
                          </span>
                        </td>
                      ) : null}
                      <td
                        className={cn(
                          'py-3 pl-3 text-right lg:px-3',
                          isUnderrated && 'hidden md:table-cell',
                        )}
                      >
                        <ChangePill value={player.change7d} />
                      </td>
                      <td className="hidden px-3 py-3 text-right lg:table-cell">
                        <div className="flex justify-end">
                          <Sparkline
                            values={player.sparkline}
                            trend={player.change7d}
                          />
                        </div>
                      </td>
                      <td className="num text-muted-foreground hidden py-3 pl-3 text-right text-xs lg:table-cell">
                        {player.ppg !== null
                          ? `${player.ppg.toFixed(1)} / ${(player.rpg ?? 0).toFixed(1)} / ${(player.apg ?? 0).toFixed(1)}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Sparkline({
  values,
  trend,
}: {
  values: number[];
  trend: number;
}) {
  if (values.length < 2) {
    return <span className="num text-muted-foreground text-xs">—</span>;
  }

  const width = 64;
  const height = 22;
  const pad = 2;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const points = values
    .map((value, index) => {
      const x =
        pad + (index / Math.max(values.length - 1, 1)) * (width - pad * 2);
      const y = height - pad - ((value - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const strokeClass =
    trend > 0.05
      ? 'stroke-up'
      : trend < -0.05
        ? 'stroke-down'
        : 'stroke-muted-foreground';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="overflow-visible"
    >
      <polyline
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        className={strokeClass}
      />
    </svg>
  );
}
