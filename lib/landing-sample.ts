export const LANDING_FEATURED_POOL = 23;

export function utcDayNumber(date = new Date()): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const day = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return Math.floor((day - start) / 86_400_000);
}

/** Pick today's featured player from the top-PR pool (stable for the UTC day). */
export function pickDailyFeatured<T>(
  players: readonly T[],
  date = new Date(),
): T | null {
  if (players.length === 0) return null;
  return players[utcDayNumber(date) % players.length] ?? null;
}
