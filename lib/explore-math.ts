export type PositionFilter = 'ALL' | 'G' | 'F' | 'C';
export type PrRangeFilter = 'all' | 'under-5' | '5-10' | '10-plus';
export type ExploreSortKey = 'pr' | 'change7d' | 'ppg' | 'name';
export type SortDirection = 'asc' | 'desc';
export type ExploreCategory = 'trending-up' | 'falling' | 'underrated';

export const UNDERRATED_MIN_PRA = 20;
export const UNDERRATED_MAX_PR = 12;

export const EXPLORE_CATEGORY_META: Record<
  ExploreCategory,
  {
    eyebrow: string;
    title: string;
    rationale: string;
    criteria: string;
  }
> = {
  'trending-up': {
    eyebrow: 'Trending up',
    title: 'Rising this week',
    rationale:
      'Prospects posting the steepest 7-day Pulse Rating gains. Strong recent box-score runs are moving the score up.',
    criteria:
      'Ranked by Pulse Rating % change over about 7 days (highest first). Only players whose rating went up.',
  },
  falling: {
    eyebrow: 'Falling',
    title: 'Cooling off',
    rationale:
      'Prospects with the sharpest 7-day Pulse Rating dips. Useful for spotting cooling production before you watch them more closely.',
    criteria:
      'Ranked by Pulse Rating % change over about 7 days (steepest drop first). Only players whose rating went down.',
  },
  underrated: {
    eyebrow: 'Underrated',
    title: 'High output, lower PR',
    rationale:
      'Prospects producing heavy box-score stats whose Pulse Rating has not caught up yet. On-court output is ahead of the score.',
    criteria: `Prioritizes prospects with ${UNDERRATED_MIN_PRA}+ PRA (PPG + RPG + APG) and PR under ${UNDERRATED_MAX_PR}, ranked by PRA ÷ PR.`,
  },
};

export function isExploreCategory(value: string): value is ExploreCategory {
  return (
    value === 'trending-up' || value === 'falling' || value === 'underrated'
  );
}

export type ExplorePlayer = {
  id: number;
  name: string;
  shortName: string;
  team: string;
  position: string;
  positionGroup: 'G' | 'F' | 'C' | 'Other';
  pr: number;
  change7d: number;
  ppg: number | null;
  rpg: number | null;
  apg: number | null;
  sparkline: number[];
};

export type ExploreFilters = {
  query: string;
  position: PositionFilter;
  team: string;
  prRange: PrRangeFilter;
};

export function normalizePositionGroup(
  position: string | null | undefined,
): 'G' | 'F' | 'C' | 'Other' {
  const value = (position ?? '').trim().toUpperCase();
  if (!value) return 'Other';
  if (value.startsWith('G') || value === 'PG' || value === 'SG') return 'G';
  if (value.startsWith('F') || value === 'SF' || value === 'PF') return 'F';
  if (value.startsWith('C')) return 'C';
  return 'Other';
}

export function filterExplorePlayers(
  players: readonly ExplorePlayer[],
  filters: ExploreFilters,
): ExplorePlayer[] {
  const q = filters.query.trim().toLowerCase();

  return players.filter((player) => {
    if (q) {
      const hay =
        `${player.name} ${player.shortName} ${player.team} ${player.position}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (
      filters.position !== 'ALL' &&
      player.positionGroup !== filters.position
    ) {
      return false;
    }

    if (filters.team !== 'ALL' && player.team !== filters.team) {
      return false;
    }

    if (filters.prRange === 'under-5' && (player.pr <= 0 || player.pr >= 5)) {
      return false;
    }
    if (filters.prRange === '5-10' && (player.pr < 5 || player.pr >= 10)) {
      return false;
    }
    if (filters.prRange === '10-plus' && player.pr < 10) return false;

    return true;
  });
}

export function sortExplorePlayers(
  players: readonly ExplorePlayer[],
  key: ExploreSortKey,
  direction: SortDirection,
): ExplorePlayer[] {
  const factor = direction === 'asc' ? 1 : -1;

  return [...players].sort((a, b) => {
    if (key === 'name') {
      return a.name.localeCompare(b.name) * factor;
    }
    if (key === 'ppg') {
      return ((a.ppg ?? -1) - (b.ppg ?? -1)) * factor;
    }
    return (a[key] - b[key]) * factor;
  });
}

export function compositeOutput(player: ExplorePlayer): number {
  return (player.ppg ?? 0) + (player.rpg ?? 0) + (player.apg ?? 0);
}

export function deriveExploreBuckets(
  players: readonly ExplorePlayer[],
  limit = 5,
) {
  const withScores = players.filter((p) => p.pr > 0);

  const trendingUp = [...withScores]
    .filter((p) => p.change7d > 0)
    .sort((a, b) => b.change7d - a.change7d || b.pr - a.pr)
    .slice(0, limit);

  const falling = [...withScores]
    .filter((p) => p.change7d < 0)
    .sort((a, b) => a.change7d - b.change7d || a.pr - b.pr)
    .slice(0, limit);

  const byValueGap = (a: ExplorePlayer, b: ExplorePlayer) =>
    compositeOutput(b) / Math.max(b.pr, 1) -
    compositeOutput(a) / Math.max(a.pr, 1);

  const strictUnderrated = withScores
    .filter(
      (p) =>
        compositeOutput(p) >= UNDERRATED_MIN_PRA && p.pr < UNDERRATED_MAX_PR,
    )
    .sort(byValueGap);

  const underrated =
    strictUnderrated.length >= limit
      ? strictUnderrated.slice(0, limit)
      : [
          ...strictUnderrated,
          ...withScores
            .filter(
              (p) =>
                compositeOutput(p) > 0 &&
                !strictUnderrated.some((s) => s.id === p.id),
            )
            .sort(byValueGap),
        ].slice(0, limit);

  return {
    trendingUp,
    falling,
    underrated:
      underrated.length > 0
        ? underrated
        : [...withScores].sort((a, b) => a.pr - b.pr).slice(0, limit),
  };
}

export function getCategoryPlayers(
  players: readonly ExplorePlayer[],
  category: ExploreCategory,
  limit = 50,
): ExplorePlayer[] {
  const buckets = deriveExploreBuckets(players, limit);
  if (category === 'trending-up') return buckets.trendingUp;
  if (category === 'falling') return buckets.falling;
  return buckets.underrated;
}
