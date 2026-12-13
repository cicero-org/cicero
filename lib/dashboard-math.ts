export type TimeRange = '1D' | '1W' | '1M' | 'All';

export const TIME_RANGES: readonly TimeRange[] = ['1D', '1W', '1M', 'All'];

export type RawTransaction = {
  playerId: number;
  type: 'buy' | 'sell';
  price: number;
  quantity: number;
  date: Date;
};

export type PlayerQuote = {
  id: number;
  name: string;
  shortName: string;
  team: string;
  position: string;
  pr: number;
  change: number;
  changePct: number;
};

export type HoldingRow = {
  playerId: number;
  name: string;
  shortName: string;
  team: string;
  shares: number;
  avgCost: number;
  currentPr: number;
  value: number;
  sharePct: number;
  dayChange: number;
  dayChangePct: number;
  totalReturn: number;
  totalReturnPct: number;
};

export type PortfolioPoint = {
  label: string;
  value: number;
};

export function aggregateHoldings(
  txs: readonly RawTransaction[],
  quotesByPlayer: ReadonlyMap<number, PlayerQuote>,
): HoldingRow[] {
  const ordered = [...txs].sort((a, b) => a.date.getTime() - b.date.getTime());
  const positions = new Map<number, { shares: number; costBasis: number }>();

  for (const tx of ordered) {
    if (!Number.isFinite(tx.quantity) || tx.quantity <= 0) continue;
    const prev = positions.get(tx.playerId) ?? { shares: 0, costBasis: 0 };

    if (tx.type === 'buy') {
      positions.set(tx.playerId, {
        shares: prev.shares + tx.quantity,
        costBasis: prev.costBasis + tx.price * tx.quantity,
      });
    } else {
      if (prev.shares <= 0) continue;
      const sold = Math.min(tx.quantity, prev.shares);
      const remaining = prev.shares - sold;
      const avg = prev.costBasis / prev.shares;
      positions.set(tx.playerId, {
        shares: remaining,
        costBasis: remaining > 0 ? avg * remaining : 0,
      });
    }
  }

  const prelim: Omit<HoldingRow, 'sharePct'>[] = [];
  let totalValue = 0;

  for (const [playerId, pos] of positions) {
    if (pos.shares <= 0) continue;
    const quote = quotesByPlayer.get(playerId);
    if (!quote) continue;

    const avgCost = pos.costBasis / pos.shares;
    const value = pos.shares * quote.pr;
    const dayChange = pos.shares * quote.change;
    const totalReturn = value - pos.costBasis;
    const totalReturnPct =
      pos.costBasis > 0 ? (totalReturn / pos.costBasis) * 100 : 0;

    totalValue += value;
    prelim.push({
      playerId,
      name: quote.name,
      shortName: quote.shortName,
      team: quote.team,
      shares: pos.shares,
      avgCost,
      currentPr: quote.pr,
      value,
      dayChange,
      dayChangePct: quote.changePct,
      totalReturn,
      totalReturnPct,
    });
  }

  return prelim
    .map((row) => ({
      ...row,
      sharePct: totalValue > 0 ? (row.value / totalValue) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

export function summarizePortfolio(holdings: readonly HoldingRow[]) {
  const totalValue = holdings.reduce((sum, h) => sum + h.value, 0);
  const dayChange = holdings.reduce((sum, h) => sum + h.dayChange, 0);
  const prevValue = totalValue - dayChange;
  const dayChangePct = prevValue > 0 ? (dayChange / prevValue) * 100 : 0;
  return { totalValue, dayChange, dayChangePct };
}

export function rankTopPerformers<T extends { changePct: number }>(
  items: readonly T[],
  limit = 5,
): T[] {
  return [...items]
    .sort((a, b) => b.changePct - a.changePct)
    .slice(0, limit);
}

export function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return value < 0 ? `−$${formatted}` : `$${formatted}`;
}

export function formatSignedCurrency(value: number): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value > 0) return `+$${formatted}`;
  if (value < 0) return `−$${formatted}`;
  return `$${formatted}`;
}

export function formatSignedPercent(value: number): string {
  const abs = Math.abs(value).toFixed(1);
  if (value > 0) return `+${abs}%`;
  if (value < 0) return `−${abs}%`;
  return `0.0%`;
}
