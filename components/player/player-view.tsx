'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import NumberFlow, { continuous } from '@number-flow/react';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { ChangePill } from '@/components/dashboard/change-pill';
import { ComingSoonButton } from '@/components/coming-soon';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  chartAxisTick,
  type ChartConfig,
} from '@/components/ui/chart';
import type { Player, PlayerStats } from '@/lib/definitions';
import {
  currentPr,
  formatAvg,
  formatGameDate,
  lastGames,
  playerDisplayName,
  prChange7d,
} from '@/lib/player-page-math';
import { cn } from '@/lib/utils';

const chartConfig = {
  score: { label: 'PR', color: 'var(--chart-1)' },
} satisfies ChartConfig;

const chartXAxisTick = {
  ...chartAxisTick,
  fontSize: 10,
};

const DESKTOP_STATS = [
  { key: 'ppg', label: 'Points', fromAvg: true },
  { key: 'apg', label: 'Assists', fromAvg: true },
  { key: 'rpg', label: 'Rebounds', fromAvg: true },
  { key: 'spg', label: 'Steals', fromAvg: false },
  { key: 'bpg', label: 'Blocks', fromAvg: false },
  { key: 'ts', label: 'TS %', fromAvg: false },
] as const;

const COMPACT_STATS = [
  { key: 'ppg', label: 'Points', fromAvg: true },
  { key: 'apg', label: 'Assists', fromAvg: true },
  { key: 'rpg', label: 'Rebounds', fromAvg: true },
  { key: 'ts', label: 'TS %', fromAvg: false },
] as const;

export function PlayerView({ player }: { player: Player }) {
  const series = player.pr_price_series ?? [];
  const pr = currentPr(series);
  const change = prChange7d(series);
  const games = lastGames(player.stats, 10);
  const name = playerDisplayName(player);
  const teamLine = [player.team_city, player.team_name]
    .filter(Boolean)
    .join(' ');
  const chartData = series.map((point, index) => ({
    label: point.label,
    score: point.score,
    pointKey: index,
  }));
  const seriesAvg =
    series.length > 0
      ? series.reduce((sum, point) => sum + point.score, 0) / series.length
      : null;
  const seriesDelta =
    series.length >= 2 && seriesAvg != null && seriesAvg !== 0 && pr != null
      ? ((pr - seriesAvg) / seriesAvg) * 100
      : null;

  return (
    <div className="flex flex-col gap-8 py-6 md:gap-10 md:py-8 lg:gap-12 lg:py-10">
      {/* Header — 12 / 8 / 4 */}
      <section aria-label="Player header" className="page-grid">
        <div className="border-border col-span-4 flex flex-col gap-4 border-b pb-5 md:col-span-8 md:flex-row md:items-center md:justify-between lg:col-span-12">
          <div className="flex min-w-0 items-center gap-4">
            <div className="border-border-strong relative size-20 shrink-0 overflow-hidden rounded-full border md:size-24">
              {player.picture ? (
                <Image
                  src={player.picture}
                  alt=""
                  fill
                  className="object-cover object-top"
                  sizes="96px"
                  priority
                />
              ) : (
                <span className="bg-muted text-muted-foreground flex size-full items-center justify-center text-sm font-medium">
                  {player.first_name?.[0]}
                  {player.last_name?.[0]}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-title text-foreground lg:text-display lg:leading-[1.05]">
                <span className="md:hidden">
                  {player.first_name}
                  <br />
                  {player.last_name}
                </span>
                <span className="hidden md:inline">{name}</span>
              </h1>
              <p className="text-body text-muted-foreground mt-1">
                {[teamLine || player.team_abbreviation, player.position]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <ComingSoonButton
            variant="secondary"
            size="lg"
            className="w-full md:w-auto"
          >
            Watch
          </ComingSoonButton>
        </div>
      </section>

      {/* Pulse Rating (4) + chart (8); stacked full-width below lg */}
      <section
        aria-label="Pulse Rating"
        className="page-grid items-stretch gap-y-6"
      >
        <div className="col-span-4 flex flex-col md:col-span-8 lg:col-span-4">
          {/* Same header stack as the chart card so eyebrows/titles share a baseline. */}
          <div className="shrink-0">
            <span className="eyebrow text-muted-foreground">Pulse Rating</span>
            <h2 className="font-display text-heading text-foreground mt-1 italic">
              Current
            </h2>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4">
            <PrNumber value={pr} />
            <div className="flex flex-col items-center gap-1">
              <span className="eyebrow text-muted-foreground">7-day</span>
              {change != null ? (
                <ChangePill value={change} />
              ) : (
                <span className="text-muted-foreground text-sm">—</span>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <ComingSoonButton size="lg" className="w-full">
              Buy <ArrowUpIcon className="size-4" aria-hidden="true" />
            </ComingSoonButton>
            <ComingSoonButton
              size="lg"
              variant="destructive"
              className="w-full"
            >
              Sell <ArrowDownIcon className="size-4" aria-hidden="true" />
            </ComingSoonButton>
          </div>
        </div>

        <div className="col-span-4 flex min-h-[220px] flex-col md:col-span-8 lg:col-span-8">
          <div className="shrink-0">
            <span className="eyebrow text-muted-foreground">PR chart</span>
            <h2 className="font-display text-heading text-foreground mt-1 italic">
              Last {Math.min(series.length, 30) || 30} games
            </h2>
          </div>
          {series.length === 0 ? (
            <p className="text-body text-muted-foreground mt-4">
              No Pulse Rating history yet for this player.
            </p>
          ) : (
            <>
              <div className="mt-4 min-h-0 flex-1">
                <ResponsiveContainer width="100%" height={180}>
                  <ChartContainer config={chartConfig} className="h-full w-full">
                    <LineChart
                      data={chartData}
                      margin={{ top: 8, left: 4, right: 20, bottom: 4 }}
                      accessibilityLayer
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke="var(--border)"
                        syncWithTicks
                      />
                      <XAxis
                        dataKey="label"
                        tick={chartXAxisTick}
                        tickMargin={8}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={28}
                        padding={{ left: 8, right: 12 }}
                      />
                      <YAxis
                        width={28}
                        tick={chartAxisTick}
                        tickLine={false}
                        axisLine={false}
                        tickCount={5}
                        domain={['auto', 'auto']}
                      />
                      <ChartTooltip
                        cursor={false}
                        content={<ChartTooltipContent hideIndicator />}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="var(--chart-1)"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 3 }}
                      />
                    </LineChart>
                  </ChartContainer>
                </ResponsiveContainer>
              </div>
              <div className="border-border mt-3 grid items-start gap-4 border-t pt-3 md:grid-cols-2 md:gap-6">
                <div className="flex flex-col gap-2">
                  <div className="flex h-4 items-center gap-2">
                    <span
                      className="bg-chart-1 inline-block h-0.5 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="eyebrow text-muted-foreground">
                      Pulse Rating
                    </span>
                  </div>
                  {seriesDelta != null ? (
                    <p className="text-body text-foreground">
                      {seriesDelta >= 0 ? 'PR up' : 'PR down'} by{' '}
                      <span className="num">
                        {Math.abs(seriesDelta).toFixed(1)}%
                      </span>{' '}
                      vs last-{series.length} avg
                    </p>
                  ) : (
                    <p className="text-body text-muted-foreground">
                      Need another PR quote before a trend % is meaningful.
                    </p>
                  )}
                  {pr != null && seriesAvg != null ? (
                    <p className="text-body text-muted-foreground">
                      Latest{' '}
                      <span className="num text-foreground">
                        {pr.toFixed(1)}
                      </span>
                      {' · '}
                      last-{series.length} avg{' '}
                      <span className="num text-foreground">
                        {seriesAvg.toFixed(1)}
                      </span>
                    </p>
                  ) : null}
                </div>
                <aside aria-label="Sentiment" className="md:text-right">
                  <div className="flex h-4 items-center md:justify-end">
                    <span className="eyebrow text-muted-foreground">
                      Sentiment
                    </span>
                  </div>
                  <p className="text-body text-muted-foreground mt-2 md:ml-auto md:max-w-[36ch]">
                    Online reputation brief for this player will land here —
                    coming soon.
                  </p>
                </aside>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Season averages — 6×2 on lg, 4×2 below */}
      <section aria-label="Season averages" className="page-grid gap-y-3">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">Season averages</span>
        </div>
        <div className="col-span-4 hidden grid-cols-6 gap-3 lg:col-span-12 lg:grid">
          {DESKTOP_STATS.map((stat) => (
            <StatTile
              key={stat.key}
              label={stat.label}
              value={
                stat.fromAvg
                  ? formatAvg(
                      player.averages?.[
                        stat.key as 'ppg' | 'apg' | 'rpg'
                      ],
                    )
                  : '—'
              }
            />
          ))}
        </div>
        <div className="col-span-4 grid grid-cols-2 gap-3 md:col-span-8 md:grid-cols-4 lg:hidden">
          {COMPACT_STATS.map((stat) => (
            <StatTile
              key={stat.key}
              label={stat.label}
              value={
                stat.fromAvg
                  ? formatAvg(
                      player.averages?.[
                        stat.key as 'ppg' | 'apg' | 'rpg'
                      ],
                    )
                  : '—'
              }
            />
          ))}
        </div>
      </section>

      <section aria-label="Game log" className="page-grid">
        <div className="col-span-4 md:col-span-8 lg:col-span-12">
          <span className="eyebrow text-muted-foreground">Game log</span>
          <h2 className="font-display text-heading text-foreground mt-1 italic">
            Last 10 games
          </h2>
          {games.length === 0 ? (
            <p className="text-body text-muted-foreground mt-4">
              No recent games yet.
            </p>
          ) : (
            <div className="border-border mt-4 overflow-x-auto border-t">
              <table className="w-full min-w-[280px] text-left">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase tracking-[0.06em]">
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Opp</th>
                    <th className="hidden py-2 pr-3 font-medium md:table-cell lg:table-cell">
                      Result
                    </th>
                    <th className="hidden py-2 pr-3 text-right font-medium md:table-cell">
                      PTS
                    </th>
                    <th className="hidden py-2 pr-3 text-right font-medium lg:table-cell">
                      REB
                    </th>
                    <th className="hidden py-2 pr-3 text-right font-medium lg:table-cell">
                      AST
                    </th>
                    <th className="py-2 text-right font-medium">PR</th>
                  </tr>
                </thead>
                <tbody>
                  {games.map((game) => (
                    <GameLogRow key={game.stats_id} game={game} />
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

function PrNumber({ value }: { value: number | null }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value != null) setDisplay(value);
  }, [value]);

  if (value == null) {
    return (
      <span className="num text-foreground text-6xl leading-none md:text-5xl">
        —
      </span>
    );
  }

  return (
    <NumberFlow
      className="num text-foreground text-6xl leading-none md:text-5xl"
      plugins={[continuous]}
      value={display}
      format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
    />
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-border border-t pt-3">
      <span className="eyebrow text-muted-foreground">{label}</span>
      <p className="num text-foreground mt-1 text-2xl leading-none">{value}</p>
    </div>
  );
}

function GameLogRow({ game }: { game: PlayerStats }) {
  return (
    <tr className="border-border border-b last:border-b-0">
      <td className="text-body text-foreground py-2.5 pr-3 whitespace-nowrap">
        {formatGameDate(game.gamedate)}
      </td>
      <td className="text-body text-foreground py-2.5 pr-3 whitespace-nowrap">
        {game.opp ?? '—'}
      </td>
      <td
        className={cn(
          'text-body text-muted-foreground hidden py-2.5 pr-3 whitespace-nowrap md:table-cell',
        )}
      >
        {game.game_result ?? '—'}
      </td>
      <td className="num text-foreground hidden py-2.5 pr-3 text-right md:table-cell">
        {game.points}
      </td>
      <td className="num text-foreground hidden py-2.5 pr-3 text-right lg:table-cell">
        {game.totReb}
      </td>
      <td className="num text-foreground hidden py-2.5 pr-3 text-right lg:table-cell">
        {game.assists}
      </td>
      <td className="num text-foreground py-2.5 text-right">
        {game.prScore != null ? Number(game.prScore).toFixed(1) : '—'}
      </td>
    </tr>
  );
}
