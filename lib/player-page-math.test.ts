import { describe, expect, it } from 'vitest';
import { formatGamePr, prChange7d } from '@/lib/player-page-math';
import type { PlayerStats, PrPricePoint } from '@/lib/definitions';

function point(score: number, daysAgo: number): PrPricePoint {
  const at = new Date('2026-03-15T12:00:00Z');
  at.setUTCDate(at.getUTCDate() - daysAgo);
  return {
    score,
    at,
    source: 'cicero_scores',
    isMock: false,
    label: 'x',
  };
}

describe('prChange7d', () => {
  it('returns null with fewer than two points', () => {
    expect(prChange7d([])).toBeNull();
    expect(prChange7d([point(70, 0)])).toBeNull();
  });

  it('uses the point at or before seven days ago when present', () => {
    const series = [point(50, 10), point(55, 3), point(60, 0)];
    // (60 - 50) / 50 * 100
    expect(prChange7d(series)).toBeCloseTo(20, 5);
  });

  it('falls back to the earliest point when none are ≥7d old', () => {
    const series = [point(50, 3), point(55, 0)];
    expect(prChange7d(series)).toBeCloseTo(10, 5);
  });
});

function game(overrides: Partial<PlayerStats>): PlayerStats {
  return {
    stats_id: 1,
    player_id: 1,
    gamedate: new Date('2026-03-15T00:00:00Z'),
    season: 2026,
    game_id: '1',
    opp: 'BOS',
    game_result: 'W',
    points: 20,
    assists: 5,
    totReb: 7,
    min: '32:00',
    fgm: 0,
    fga: 0,
    fgp: 0,
    ftm: 0,
    fta: 0,
    ftp: 0,
    tpm: 0,
    tpa: 0,
    tpp: 0,
    offReb: 0,
    defReb: 0,
    pFouls: 0,
    steals: 0,
    turnovers: 0,
    blocks: 0,
    plusMinus: '0',
    created_at: new Date('2026-03-15T00:00:00Z'),
    comment: null,
    prScore: 24,
    is_mock: false,
    ...overrides,
  };
}

describe('formatGamePr', () => {
  it('labels DNP comments instead of 0.0', () => {
    expect(
      formatGamePr(game({ prScore: 0, points: 0, min: '0', comment: 'DNP - Injury' })),
    ).toBe('DNP');
  });

  it('shows a real score when the player played', () => {
    expect(formatGamePr(game({ prScore: 18 }))).toBe('18.0');
  });
});
