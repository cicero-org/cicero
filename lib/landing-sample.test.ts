import { describe, expect, it } from 'vitest';
import {
  foldPlayerName,
  pickDailyFeatured,
  playersByJerseySales,
  utcDayNumber,
} from '@/lib/landing-sample';

describe('pickDailyFeatured', () => {
  it('returns null for an empty pool', () => {
    expect(pickDailyFeatured([])).toBeNull();
  });

  it('rotates through the pool by UTC day', () => {
    const pool = ['a', 'b', 'c'];
    const day0 = new Date(Date.UTC(2026, 0, 1));
    const day1 = new Date(Date.UTC(2026, 0, 2));
    expect(utcDayNumber(day0)).toBe(0);
    expect(pickDailyFeatured(pool, day0)).toBe('a');
    expect(pickDailyFeatured(pool, day1)).toBe('b');
  });
});

describe('playersByJerseySales', () => {
  it('keeps 2025-26 sales order and skips names missing from the roster', () => {
    const roster = [
      { name: 'Kevin Durant', id: 1 },
      { name: 'Stephen Curry', id: 2 },
      { name: 'Luka Dončić', id: 3 },
    ];
    expect(playersByJerseySales(roster).map((p) => p.id)).toEqual([2, 3, 1]);
    expect(foldPlayerName('Nikola Jokić')).toBe('nikola jokic');
  });
});
