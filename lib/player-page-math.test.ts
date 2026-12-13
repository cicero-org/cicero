import { describe, expect, it } from 'vitest';
import { prChange7d } from '@/lib/player-page-math';
import type { PrPricePoint } from '@/lib/definitions';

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
