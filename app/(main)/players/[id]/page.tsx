import { notFound } from 'next/navigation';
import { fetchPlayerDataByID } from '@/lib/data/players';
import { PlayerView } from '@/components/player/player-view';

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

  return <PlayerView player={player} />;
}
