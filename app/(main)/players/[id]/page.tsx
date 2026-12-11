import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import {
  PlayerDetailsStaticSkeleton,
  PlayerStatsChartSkeleton,
  PlayerActionBarSkeleton,
} from '@/components/layout/skeletons';
import { fetchPlayerDataByID } from '@/lib/data/players';
import { PlayerDetailsStatic } from '@/components/player/player-detail-static';
import { PlayerStatsChart } from '@/components/player/player-stats-chart';
import PlayerActionBar from '@/components/player/player-action-bar';

export default async function PlayerDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const playerId = Number(id);

  if (!Number.isInteger(playerId)) notFound();

  const player = await fetchPlayerDataByID(playerId);

  if (!player) notFound();

  const priceSeries = player.pr_price_series ?? [];

  return (
    <div className="flex h-fit w-full flex-col gap-2 md:grid md:grid-cols-8 md:grid-rows-[350px_auto]">
      <Suspense fallback={<PlayerDetailsStaticSkeleton />}>
        <PlayerDetailsStatic player={player} />
      </Suspense>

      <Suspense fallback={<PlayerStatsChartSkeleton />}>
        <PlayerStatsChart priceSeries={priceSeries} />
      </Suspense>

      <Suspense fallback={<PlayerActionBarSkeleton />}>
        <PlayerActionBar averages={player.averages} />
      </Suspense>
    </div>
  );
}
