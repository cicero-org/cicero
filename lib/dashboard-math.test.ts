import { describe, expect, it } from 'vitest';
import {
  aggregateHoldings,
  formatCurrency,
  formatSignedCurrency,
  formatSignedPercent,
  rankTopPerformers,
  summarizePortfolio,
  type PlayerQuote,
  type RawTransaction,
} from '@/lib/dashboard-math';

const QUOTES = new Map<number, PlayerQuote>([
  [
    1,
    {
      id: 1,
      name: 'Player Alpha',
      shortName: 'P. Alpha',
      team: 'BOS',
      position: 'G',
      pr: 80,
      change: 4,
      changePct: 5.26,
    },
  ],
  [
    2,
    {
      id: 2,
      name: 'Player Beta',
      shortName: 'P. Beta',
      team: 'OKC',
      position: 'F',
      pr: 60,
      change: -3,
      changePct: -4.76,
    },
  ],
]);

describe('aggregateHoldings', () => {
  it('nets buys and sells using average cost and computes portfolio share', () => {
    const txs: RawTransaction[] = [
      { playerId: 1, type: 'buy', price: 50, quantity: 2, date: new Date('2026-01-01') },
      { playerId: 1, type: 'buy', price: 70, quantity: 2, date: new Date('2026-01-02') },
      { playerId: 1, type: 'sell', price: 75, quantity: 1, date: new Date('2026-01-03') },
      { playerId: 2, type: 'buy', price: 60, quantity: 1, date: new Date('2026-01-04') },
    ];

    const holdings = aggregateHoldings(txs, QUOTES);
    expect(holdings).toHaveLength(2);

    // Player 1: 3 shares @ avg cost $60 -> value $240, return +$60 (+33.33%), share 80%
    expect(holdings[0].playerId).toBe(1);
    expect(holdings[0].shares).toBe(3);
    expect(holdings[0].avgCost).toBeCloseTo(60, 2);
    expect(holdings[0].value).toBeCloseTo(240, 2);
    expect(holdings[0].totalReturn).toBeCloseTo(60, 2);
    expect(holdings[0].sharePct).toBeCloseTo(80, 2);

    // Player 2: 1 share @ $60 -> value $60, share 20%
    expect(holdings[1].playerId).toBe(2);
    expect(holdings[1].sharePct).toBeCloseTo(20, 2);
  });

  it('drops positions that have been fully sold', () => {
    const txs: RawTransaction[] = [
      { playerId: 1, type: 'buy', price: 50, quantity: 2, date: new Date('2026-01-01') },
      { playerId: 1, type: 'sell', price: 80, quantity: 2, date: new Date('2026-01-02') },
    ];

    expect(aggregateHoldings(txs, QUOTES)).toEqual([]);
  });
});

describe('summarizePortfolio', () => {
  it('computes total value and weighted day change percentage', () => {
    const holdings = aggregateHoldings(
      [
        { playerId: 1, type: 'buy', price: 50, quantity: 2, date: new Date('2026-01-01') },
        { playerId: 2, type: 'buy', price: 60, quantity: 1, date: new Date('2026-01-02') },
      ],
      QUOTES,
    );

    // Total value = 160 + 60 = 220; dayChange = +8 - 3 = +5; prevValue = 215
    const summary = summarizePortfolio(holdings);
    expect(summary.totalValue).toBeCloseTo(220, 2);
    expect(summary.dayChange).toBeCloseTo(5, 2);
    expect(summary.dayChangePct).toBeCloseTo((5 / 215) * 100, 2);
  });
});

describe('rankTopPerformers', () => {
  it('orders performers by highest percentage change first', () => {
    const ranked = rankTopPerformers(Array.from(QUOTES.values()), 2);
    expect(ranked.map((q) => q.id)).toEqual([1, 2]);
  });
});

describe('currency and percent formatters', () => {
  it('uses typographic minus and explicit signs', () => {
    expect(formatCurrency(0)).toBe('$0.00');
    expect(formatCurrency(1234.5)).toBe('$1,234.50');
    expect(formatSignedCurrency(12.3)).toBe('+$12.30');
    expect(formatSignedCurrency(-12.3)).toBe('−$12.30');
    expect(formatSignedPercent(2.44)).toBe('+2.4%');
    expect(formatSignedPercent(-1.12)).toBe('−1.1%');
    expect(formatSignedPercent(0)).toBe('0.0%');
  });
});
