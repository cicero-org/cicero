export const SCORE_QUOTE_LIMIT = 1200;
export const SCORES_PER_PLAYER = 6;
export const CHANGE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export type ScoreQuote = {
  playerId: number;
  score: number;
  calculatedAt: Date | null;
};

/** Keep the newest `max` quotes per player (newest first). */
export function groupScoresByPlayer(
  rows: readonly ScoreQuote[],
  max = SCORES_PER_PLAYER,
): Map<number, ScoreQuote[]> {
  const scoresByPlayer = new Map<number, ScoreQuote[]>();
  for (const row of rows) {
    if (!Number.isFinite(row.score)) continue;
    const list = scoresByPlayer.get(row.playerId) ?? [];
    if (list.length < max) {
      list.push(row);
      scoresByPlayer.set(row.playerId, list);
    }
  }
  return scoresByPlayer;
}

export function percentChange(latest: number, earlier: number): number {
  if (!(earlier > 0) || !Number.isFinite(latest)) return 0;
  return ((latest - earlier) / earlier) * 100;
}

/**
 * % change from the newest quote to the quote at or before `windowMs`.
 * Falls back to the oldest kept quote when nothing is that old.
 */
export function changeOverWindow(
  quotesNewestFirst: readonly ScoreQuote[],
  windowMs = CHANGE_WINDOW_MS,
): { latest: number; earlier: number; changePct: number } {
  const latest = quotesNewestFirst[0];
  const latestScore = latest?.score ?? 0;
  if (!latest || quotesNewestFirst.length < 2) {
    return { latest: latestScore, earlier: latestScore, changePct: 0 };
  }

  const latestAt = latest.calculatedAt?.getTime() ?? 0;
  const cutoff = latestAt > 0 ? latestAt - windowMs : 0;

  let earlier = quotesNewestFirst[quotesNewestFirst.length - 1]!;
  for (const quote of quotesNewestFirst.slice(1)) {
    earlier = quote;
    const at = quote.calculatedAt?.getTime() ?? 0;
    if (cutoff > 0 && at > 0 && at <= cutoff) break;
  }

  return {
    latest: latestScore,
    earlier: earlier.score,
    changePct: percentChange(latestScore, earlier.score),
  };
}
