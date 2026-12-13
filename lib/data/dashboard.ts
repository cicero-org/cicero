import 'server-only';

import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/server/db';
import { ciceroScores, players } from '@/server/db/schema/combine';
import { transactions } from '@/server/db/schema/transactions';
import {
  aggregateHoldings,
  rankTopPerformers,
  summarizePortfolio,
  type HoldingRow,
  type PlayerQuote,
  type PortfolioPoint,
  type RawTransaction,
  type TimeRange,
} from '@/lib/dashboard-math';

export type DashboardData = {
  holdings: HoldingRow[];
  totalValue: number;
  dayChange: number;
  dayChangePct: number;
  seriesByRange: Record<TimeRange, PortfolioPoint[]>;
  topPerformers: PlayerQuote[];
  picks: PlayerQuote[];
};

function buildFallbackSeries(totalValue: number, dayChange: number): Record<TimeRange, PortfolioPoint[]> {
  const prev = Math.max(0, totalValue - dayChange);
  const lerp = (start: number, end: number, steps: string[]) =>
    steps.map((label, index) => {
      const t = steps.length <= 1 ? 1 : index / (steps.length - 1);
      // Slight deterministic curve between start and end
      const wave = Math.sin(t * Math.PI) * (end - start) * 0.15;
      return {
        label,
        value: Number(Math.max(0, start + (end - start) * t + wave).toFixed(2)),
      };
    });

  return {
    '1D': lerp(prev, totalValue, ['Open', '11a', '1p', '3p', '5p', 'Now']),
    '1W': lerp(totalValue * 0.96, totalValue, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today']),
    '1M': lerp(totalValue * 0.91, totalValue, ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Today']),
    All: lerp(totalValue * 0.84, totalValue, ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Now']),
  };
}

export async function fetchDashboardData(userId: string): Promise<DashboardData> {
  const [userTxs, recentScores] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(eq(transactions.user_id, userId)),
    db
      .select({
        playerId: ciceroScores.player_id,
        score: ciceroScores.cicero_score,
        calculatedAt: ciceroScores.calculated_at,
      })
      .from(ciceroScores)
      .orderBy(desc(ciceroScores.calculated_at))
      .limit(300),
  ]);

  // Group up to 2 most recent scores per player to compute latest PR and change.
  const scoresByPlayer = new Map<number, number[]>();
  for (const row of recentScores) {
    const val = Number(row.score);
    if (!Number.isFinite(val)) continue;
    const list = scoresByPlayer.get(row.playerId) ?? [];
    if (list.length < 2) {
      list.push(val);
      scoresByPlayer.set(row.playerId, list);
    }
  }

  const candidateIds = new Set<number>([
    ...scoresByPlayer.keys(),
    ...userTxs.map((t) => t.player_id),
  ]);

  const playerRows =
    candidateIds.size > 0
      ? await db
          .select({
            id: players.id,
            name: players.display_first_last,
            shortName: players.display_fi_last,
            team: players.team_abbreviation,
            position: players.position,
            rosterstatus: players.rosterstatus,
          })
          .from(players)
          .where(inArray(players.id, Array.from(candidateIds)))
      : await db
          .select({
            id: players.id,
            name: players.display_first_last,
            shortName: players.display_fi_last,
            team: players.team_abbreviation,
            position: players.position,
            rosterstatus: players.rosterstatus,
          })
          .from(players)
          .where(eq(players.rosterstatus, 'Active'))
          .limit(12);

  const quotesByPlayer = new Map<number, PlayerQuote>();
  for (const p of playerRows) {
    const scores = scoresByPlayer.get(p.id) ?? [];
    const latest = scores[0] ?? 0;
    const previous = scores[1] ?? latest;
    const change = latest - previous;
    const changePct = previous > 0 ? (change / previous) * 100 : 0;

    quotesByPlayer.set(p.id, {
      id: p.id,
      name: p.name,
      shortName: p.shortName,
      team: p.team,
      position: p.position || '—',
      pr: latest,
      change,
      changePct,
    });
  }

  const rawTxs: RawTransaction[] = userTxs.map((tx) => ({
    playerId: tx.player_id,
    type: tx.transaction_type,
    price: tx.price,
    quantity: tx.quantity,
    date: tx.transaction_date,
  }));

  const holdings = aggregateHoldings(rawTxs, quotesByPlayer);
  const { totalValue, dayChange, dayChangePct } = summarizePortfolio(holdings);

  const activeQuotes = Array.from(quotesByPlayer.values()).filter(
    (q) => q.pr > 0,
  );
  const ownedIds = new Set(holdings.map((h) => h.playerId));

  // When holding: top performers come from owned players; otherwise market-wide movers.
  const topPerformers: PlayerQuote[] =
    holdings.length > 0
      ? rankTopPerformers(
          holdings
            .map((h) => quotesByPlayer.get(h.playerId))
            .filter((q): q is PlayerQuote => Boolean(q)),
          4,
        )
      : rankTopPerformers(activeQuotes, 5);

  const picks = activeQuotes
    .filter((q) => !ownedIds.has(q.id))
    .sort((a, b) => b.pr - a.pr)
    .slice(0, holdings.length > 0 ? 4 : 6);

  return {
    holdings,
    totalValue,
    dayChange,
    dayChangePct,
    seriesByRange: buildFallbackSeries(totalValue, dayChange),
    topPerformers,
    picks,
  };
}

/** Dev-only preview helper to inspect the with-holdings wireframe before trading ships. */
export function buildDevPreviewHoldings(base: DashboardData): DashboardData {
  const pool = [...base.picks, ...base.topPerformers];
  const unique = Array.from(new Map(pool.map((p) => [p.id, p])).values());
  const samplePlayers = unique.slice(0, 4);

  if (samplePlayers.length === 0) return base;

  const syntheticQuotes = new Map<number, PlayerQuote>();
  const txs: RawTransaction[] = [];

  samplePlayers.forEach((p, idx) => {
    const basePr = p.pr > 0 ? p.pr : 64 + idx * 9;
    const pct = [4.2, -1.8, 2.7, 0.9][idx] ?? 1.5;
    const change = (basePr * pct) / 100;
    syntheticQuotes.set(p.id, {
      ...p,
      pr: basePr,
      change,
      changePct: pct,
    });
    txs.push({
      playerId: p.id,
      type: 'buy',
      price: basePr * (idx === 1 ? 1.04 : 0.92),
      quantity: 3 - Math.min(idx, 2) + 1,
      date: new Date(2026, 0, idx + 1),
    });
  });

  const holdings = aggregateHoldings(txs, syntheticQuotes);
  const { totalValue, dayChange, dayChangePct } = summarizePortfolio(holdings);
  const ownedIds = new Set(holdings.map((h) => h.playerId));

  return {
    holdings,
    totalValue,
    dayChange,
    dayChangePct,
    seriesByRange: buildFallbackSeries(totalValue, dayChange),
    topPerformers: rankTopPerformers(Array.from(syntheticQuotes.values()), 4),
    picks: unique.filter((p) => !ownedIds.has(p.id)).slice(0, 4),
  };
}
