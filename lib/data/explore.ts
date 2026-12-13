import 'server-only';

import { unstable_cache } from 'next/cache';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/server/db';
import {
  ciceroScores,
  playerAverages,
  players,
} from '@/server/db/schema/combine';
import {
  normalizePositionGroup,
  type ExplorePlayer,
} from '@/lib/explore-math';

export type ExploreData = {
  players: ExplorePlayer[];
  teams: string[];
};

async function loadExploreData(): Promise<ExploreData> {
  const [activePlayers, averagesRows, recentScores] = await Promise.all([
    db
      .select({
        id: players.id,
        name: players.display_first_last,
        shortName: players.display_fi_last,
        team: players.team_abbreviation,
        position: players.position,
      })
      .from(players)
      .where(eq(players.rosterstatus, 'Active'))
      .limit(200),
    db
      .select({
        playerId: playerAverages.player_id,
        ppg: playerAverages.ppg,
        rpg: playerAverages.rpg,
        apg: playerAverages.apg,
      })
      .from(playerAverages),
    db
      .select({
        playerId: ciceroScores.player_id,
        score: ciceroScores.cicero_score,
        calculatedAt: ciceroScores.calculated_at,
      })
      .from(ciceroScores)
      .orderBy(desc(ciceroScores.calculated_at))
      .limit(1200),
  ]);

  const avgByPlayer = new Map<
    number,
    { ppg: number | null; rpg: number | null; apg: number | null }
  >();
  for (const row of averagesRows) {
    if (!avgByPlayer.has(row.playerId)) {
      avgByPlayer.set(row.playerId, {
        ppg: row.ppg,
        rpg: row.rpg,
        apg: row.apg,
      });
    }
  }

  // Keep up to 6 most recent scores per player (newest first).
  const scoresByPlayer = new Map<number, number[]>();
  for (const row of recentScores) {
    const val = Number(row.score);
    if (!Number.isFinite(val)) continue;
    const list = scoresByPlayer.get(row.playerId) ?? [];
    if (list.length < 6) {
      list.push(val);
      scoresByPlayer.set(row.playerId, list);
    }
  }

  const explorePlayers: ExplorePlayer[] = activePlayers
    .map((p) => {
      const scoresDesc = scoresByPlayer.get(p.id) ?? [];
      const latest = scoresDesc[0] ?? 0;
      const earliest = scoresDesc[scoresDesc.length - 1] ?? latest;
      const change7d =
        earliest > 0 ? ((latest - earliest) / earliest) * 100 : 0;
      const avg = avgByPlayer.get(p.id);

      return {
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        team: p.team || '—',
        position: p.position || '—',
        positionGroup: normalizePositionGroup(p.position),
        pr: latest,
        change7d,
        ppg: avg?.ppg ?? null,
        rpg: avg?.rpg ?? null,
        apg: avg?.apg ?? null,
        sparkline: [...scoresDesc].reverse(),
      };
    })
    .sort((a, b) => b.pr - a.pr || (b.ppg ?? 0) - (a.ppg ?? 0));

  const teams = Array.from(
    new Set(
      explorePlayers
        .map((p) => p.team)
        .filter((team) => team && team !== '—'),
    ),
  ).sort();

  return { players: explorePlayers, teams };
}

export const fetchExploreData = unstable_cache(
  loadExploreData,
  ['explore-data'],
  { revalidate: 300 },
);
