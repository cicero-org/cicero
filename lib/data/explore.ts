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
import {
  SCORE_QUOTE_LIMIT,
  SCORES_PER_PLAYER,
  changeOverWindow,
  groupScoresByPlayer,
} from '@/lib/quote-window';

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
      .limit(SCORE_QUOTE_LIMIT),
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

  const scoresByPlayer = groupScoresByPlayer(
    recentScores.map((row) => ({
      playerId: row.playerId,
      score: Number(row.score),
      calculatedAt: row.calculatedAt,
    })),
    SCORES_PER_PLAYER,
  );

  const explorePlayers: ExplorePlayer[] = activePlayers
    .map((p) => {
      const quotes = scoresByPlayer.get(p.id) ?? [];
      const { latest, changePct } = changeOverWindow(quotes);
      const avg = avgByPlayer.get(p.id);

      return {
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        team: p.team || '—',
        position: p.position || '—',
        positionGroup: normalizePositionGroup(p.position),
        pr: latest,
        change7d: changePct,
        ppg: avg?.ppg ?? null,
        rpg: avg?.rpg ?? null,
        apg: avg?.apg ?? null,
        sparkline: [...quotes].reverse().map((q) => q.score),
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
