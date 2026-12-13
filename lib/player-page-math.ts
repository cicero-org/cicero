import type { Player, PlayerStats, PrPricePoint } from '@/lib/definitions';
import { getCurrentPrPrice } from '@/lib/pr-price';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** 7-day PR % change from the price series (latest vs closest point ≥7d earlier). */
export function prChange7d(series: PrPricePoint[]): number | null {
  if (series.length < 2) return null;
  const latest = series[series.length - 1];
  if (!latest || latest.score <= 0) return null;

  const cutoff = latest.at.getTime() - 7 * MS_PER_DAY;
  let earlier: PrPricePoint | null = null;
  for (let i = series.length - 2; i >= 0; i -= 1) {
    const point = series[i];
    if (!point) continue;
    earlier = point;
    if (point.at.getTime() <= cutoff) break;
  }
  if (!earlier || earlier.score <= 0) return null;
  return ((latest.score - earlier.score) / earlier.score) * 100;
}

export function lastGames(stats: PlayerStats[] | undefined, n: number) {
  if (!stats?.length) return [];
  return [...stats]
    .sort((a, b) => b.gamedate.getTime() - a.gamedate.getTime())
    .slice(0, n);
}

export function formatGameDate(date: Date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatAvg(value: number | null | undefined) {
  if (value == null || Number.isNaN(value)) return '—';
  return Number(value).toFixed(1);
}

export function playerDisplayName(player: Player) {
  return (
    player.display_first_last?.trim() ||
    `${player.first_name} ${player.last_name}`.trim()
  );
}

export function currentPr(series: PrPricePoint[]) {
  return getCurrentPrPrice(series)?.score ?? null;
}

export function didNotPlay(game: PlayerStats): boolean {
  const comment = (game.comment ?? '').toUpperCase();
  if (/\bDNP\b|\bDND\b|DID NOT PLAY|DID NOT DRESS/.test(comment)) {
    return true;
  }
  const minutes = (game.min ?? '').trim();
  const noMinutes = minutes === '' || minutes === '0' || minutes === '00:00';
  return noMinutes && (game.points ?? 0) === 0 && (game.prScore === 0 || game.prScore == null);
}

export function formatGamePr(game: PlayerStats): string {
  if (didNotPlay(game)) return 'DNP';
  if (game.prScore == null) return '—';
  return Number(game.prScore).toFixed(1);
}

/** DNP/DND for a PR chart quote that may carry matched box-score fields. */
export function didNotPlayPrPoint(
  point: Pick<PrPricePoint, 'points' | 'min' | 'comment'>,
): boolean {
  const comment = (point.comment ?? '').toUpperCase();
  if (/\bDNP\b|\bDND\b|DID NOT PLAY|DID NOT DRESS/.test(comment)) {
    return true;
  }
  const minutes = (point.min ?? '').trim();
  const noMinutes = minutes === '' || minutes === '0' || minutes === '00:00';
  return noMinutes && (point.points ?? 0) === 0;
}

/** Chart row payload: PR quote plus game context for the hover tooltip. */
export function toPrChartPoint(point: PrPricePoint, index: number) {
  return {
    label: point.label,
    score: point.score,
    pointKey: index,
    points: point.points,
    assists: point.assists,
    rebounds: point.rebounds,
    opp: point.opp ?? null,
    gameResult: point.gameResult ?? null,
    min: point.min,
    comment: point.comment ?? null,
    isDNP: didNotPlayPrPoint(point),
  };
}
