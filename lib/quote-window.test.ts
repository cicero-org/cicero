import { describe, expect, it } from 'vitest';
import {
  changeOverWindow,
  groupScoresByPlayer,
  percentChange,
} from '@/lib/quote-window';

const day = 24 * 60 * 60 * 1000;

function quote(
  playerId: number,
  score: number,
  daysAgo: number,
) {
  return {
    playerId,
    score,
    calculatedAt: new Date(Date.UTC(2026, 2, 15) - daysAgo * day),
  };
}

describe('groupScoresByPlayer', () => {
  it('keeps the newest quotes up to the cap, in arrival order', () => {
    const rows = [
      quote(1, 40, 0),
      quote(1, 18, 1),
      quote(1, 11, 2),
      quote(2, 8, 0),
    ];
    const grouped = groupScoresByPlayer(rows, 2);
    expect(grouped.get(1)?.map((q) => q.score)).toEqual([40, 18]);
    expect(grouped.get(2)?.map((q) => q.score)).toEqual([8]);
  });
});

describe('changeOverWindow', () => {
  it('uses the quote at or before seven days when present', () => {
    const quotes = [quote(1, 60, 0), quote(1, 55, 3), quote(1, 50, 10)];
    expect(changeOverWindow(quotes).changePct).toBeCloseTo(20, 5);
  });

  it('falls back to the oldest kept quote when none are ≥7d old', () => {
    const quotes = [quote(1, 55, 0), quote(1, 50, 3)];
    expect(changeOverWindow(quotes).changePct).toBeCloseTo(10, 5);
  });

  it('returns 0 when there is only one quote', () => {
    expect(changeOverWindow([quote(1, 40, 0)]).changePct).toBe(0);
  });
});

describe('percentChange', () => {
  it('returns 0 when the earlier score is not positive', () => {
    expect(percentChange(40, 0)).toBe(0);
  });
});
