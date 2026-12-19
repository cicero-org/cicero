import { describe, expect, it } from 'vitest';
import {
  deriveExploreBuckets,
  filterExplorePlayers,
  getCategoryPlayers,
  isExploreCategory,
  normalizePositionGroup,
  sortExplorePlayers,
  type ExplorePlayer,
} from '@/lib/explore-math';

const SAMPLE: ExplorePlayer[] = [
  {
    id: 1,
    name: 'Luka Doncic',
    shortName: 'L. Doncic',
    team: 'LAL',
    position: 'Guard',
    positionGroup: 'G',
    pr: 18.5,
    change7d: 5.4,
    ppg: 31.2,
    rpg: 8.8,
    apg: 9.1,
    sparkline: [16, 17, 17.8, 18.5],
  },
  {
    id: 2,
    name: 'Paolo Banchero',
    shortName: 'P. Banchero',
    team: 'ORL',
    position: 'Forward',
    positionGroup: 'F',
    pr: 9.0,
    change7d: -3.2,
    ppg: 25.6,
    rpg: 7.1,
    apg: 5.0,
    sparkline: [10, 9.5, 9.2, 9.0],
  },
  {
    id: 3,
    name: 'Walker Kessler',
    shortName: 'W. Kessler',
    team: 'UTA',
    position: 'Center',
    positionGroup: 'C',
    pr: 4.5,
    change7d: 1.8,
    ppg: 11.4,
    rpg: 11.8,
    apg: 1.5,
    sparkline: [4.0, 4.2, 4.5],
  },
];

describe('normalizePositionGroup', () => {
  it('maps NBA position strings into G, F, C, or Other', () => {
    expect(normalizePositionGroup('Guard-Forward')).toBe('G');
    expect(normalizePositionGroup('Forward-Center')).toBe('F');
    expect(normalizePositionGroup('Center')).toBe('C');
    expect(normalizePositionGroup('')).toBe('Other');
  });
});

describe('filterExplorePlayers', () => {
  it('filters by query, position, team, and PR range', () => {
    expect(
      filterExplorePlayers(SAMPLE, {
        query: 'luka',
        position: 'ALL',
        team: 'ALL',
        prRange: 'all',
      }).map((p) => p.id),
    ).toEqual([1]);

    expect(
      filterExplorePlayers(SAMPLE, {
        query: '',
        position: 'F',
        team: 'ALL',
        prRange: '5-10',
      }).map((p) => p.id),
    ).toEqual([2]);

    expect(
      filterExplorePlayers(SAMPLE, {
        query: '',
        position: 'ALL',
        team: 'UTA',
        prRange: 'under-5',
      }).map((p) => p.id),
    ).toEqual([3]);

    expect(
      filterExplorePlayers(SAMPLE, {
        query: '',
        position: 'ALL',
        team: 'ALL',
        prRange: '10-plus',
      }).map((p) => p.id),
    ).toEqual([1]);
  });

  it('keeps PR range boundaries mutually exclusive', () => {
    const boundary: ExplorePlayer[] = [
      { ...SAMPLE[0], id: 9, pr: 0 },
      { ...SAMPLE[0], id: 10, pr: 5.0 },
      { ...SAMPLE[0], id: 11, pr: 10.0 },
    ];
    expect(
      filterExplorePlayers(boundary, {
        query: '',
        position: 'ALL',
        team: 'ALL',
        prRange: 'under-5',
      }),
    ).toEqual([]);
    expect(
      filterExplorePlayers(boundary, {
        query: '',
        position: 'ALL',
        team: 'ALL',
        prRange: '5-10',
      }).map((p) => p.id),
    ).toEqual([10]);
    expect(
      filterExplorePlayers(boundary, {
        query: '',
        position: 'ALL',
        team: 'ALL',
        prRange: '10-plus',
      }).map((p) => p.id),
    ).toEqual([11]);
  });
});

describe('sortExplorePlayers', () => {
  it('sorts by numeric fields and player name', () => {
    expect(sortExplorePlayers(SAMPLE, 'pr', 'desc').map((p) => p.id)).toEqual([
      1, 2, 3,
    ]);
    expect(
      sortExplorePlayers(SAMPLE, 'change7d', 'asc').map((p) => p.id),
    ).toEqual([2, 3, 1]);
    expect(sortExplorePlayers(SAMPLE, 'name', 'asc').map((p) => p.id)).toEqual([
      1, 2, 3,
    ]);
  });
});

describe('deriveExploreBuckets', () => {
  it('ranks trendingUp, falling, and underrated players', () => {
    const { trendingUp, falling, underrated } = deriveExploreBuckets(SAMPLE, 2);
    expect(trendingUp[0].id).toBe(1);
    expect(falling[0].id).toBe(2);
    // Walker (24.7 PRA / 4.5 PR = 5.49) vs Paolo (37.7 PRA / 9.0 PR = 4.19); Luka (18.5 PR) excluded by PR < 12
    expect(underrated.map((p) => p.id)).toEqual([3, 2]);
  });

  it('keeps Rising this week to positive movers only', () => {
    const mixed: ExplorePlayer[] = [
      ...SAMPLE,
      {
        ...SAMPLE[0],
        id: 9,
        name: 'Flat Line',
        shortName: 'F. Line',
        change7d: 0,
        pr: 19,
      },
    ];
    const { trendingUp, falling } = deriveExploreBuckets(mixed, 10);
    expect(trendingUp.every((p) => p.change7d > 0)).toBe(true);
    expect(falling.every((p) => p.change7d < 0)).toBe(true);
    expect(trendingUp.map((p) => p.id)).toEqual([1, 3]);
    expect(falling.map((p) => p.id)).toEqual([2]);
  });
});

describe('explore category helpers', () => {
  it('validates slugs and returns the matching category list', () => {
    expect(isExploreCategory('trending-up')).toBe(true);
    expect(isExploreCategory('falling')).toBe(true);
    expect(isExploreCategory('underrated')).toBe(true);
    expect(isExploreCategory('other')).toBe(false);

    expect(getCategoryPlayers(SAMPLE, 'trending-up', 2)[0].id).toBe(1);
    expect(getCategoryPlayers(SAMPLE, 'falling', 2)[0].id).toBe(2);
    expect(getCategoryPlayers(SAMPLE, 'underrated', 2).map((p) => p.id)).toEqual(
      [3, 2],
    );
  });
});
