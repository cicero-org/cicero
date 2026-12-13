/**
 * 2025-26 regular-season jersey sales, NBAStore.com / Fanatics.
 * The league published a top 15, not 23.
 */
export const JERSEY_SALES_2025_26 = [
  'Stephen Curry',
  'Luka Doncic',
  'Jalen Brunson',
  'Victor Wembanyama',
  'LeBron James',
  'Anthony Edwards',
  'Jayson Tatum',
  'Shai Gilgeous-Alexander',
  'Cooper Flagg',
  'Nikola Jokic',
  'Kevin Durant',
  'Tyrese Maxey',
  'Devin Booker',
  'Cade Cunningham',
  'LaMelo Ball',
] as const;

export function utcDayNumber(date = new Date()): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const day = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  return Math.floor((day - start) / 86_400_000);
}

export function foldPlayerName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Keep roster players that appear on the jersey list, in sales order. */
export function playersByJerseySales<T extends { name: string }>(
  players: readonly T[],
): T[] {
  const byName = new Map(players.map((player) => [foldPlayerName(player.name), player]));
  return JERSEY_SALES_2025_26.flatMap((name) => {
    const player = byName.get(foldPlayerName(name));
    return player ? [player] : [];
  });
}

/** Pick today's featured player from the pool (stable for the UTC day). */
export function pickDailyFeatured<T>(
  players: readonly T[],
  date = new Date(),
): T | null {
  if (players.length === 0) return null;
  return players[utcDayNumber(date) % players.length] ?? null;
}
