/**
 * Official Indonesia Stock Exchange (BEI / IDX) Market Microstructure Rules:
 *   - 1 Lot = 100 shares
 *   - Official 5-tier Tick Size (Fraksi Harga BEI)
 *   - Realistic retail broker fee + PPh Final tax simulation (Buy 0.15%, Sell 0.25%)
 */

export const SHARES_PER_LOT = 100;
export const DEFAULT_BUY_FEE_RATE = 0.0015; // 0.15% (broker + levy + VAT)
export const DEFAULT_SELL_FEE_RATE = 0.0025; // 0.25% (broker + levy + 0.10% PPh Final)

export function getIdxTickSize(price: number): number {
  if (!Number.isFinite(price) || price < 200) return 1;
  if (price < 500) return 2;
  if (price < 2000) return 5;
  if (price < 5000) return 10;
  return 25;
}

export function snapToIdxTick(price: number): number {
  if (!Number.isFinite(price) || price <= 1) return 1;
  const tick = getIdxTickSize(price);
  return Math.max(1, Math.round(price / tick) * tick);
}

export function stepIdxTick(price: number, direction: 1 | -1): number {
  const current = snapToIdxTick(price);
  if (direction === 1) {
    const tick = getIdxTickSize(current);
    return current + tick;
  }
  // Stepping down across tier boundaries
  const probe = Math.max(1, current - 1);
  const tick = getIdxTickSize(probe);
  return Math.max(1, current - tick);
}

export interface OrderCostBreakdown {
  lots: number;
  shares: number;
  price: number;
  grossAmount: number;
  feeRate: number;
  feeAmount: number;
  netAmount: number; // Total debit for BUY, net credit for SELL
}

export function calculateOrderBreakdown(
  side: "BUY" | "SELL",
  price: number,
  lots: number,
  includeFees = true
): OrderCostBreakdown {
  const cleanLots = Math.max(0, Math.floor(lots));
  const cleanPrice = Math.max(1, Math.round(price));
  const shares = cleanLots * SHARES_PER_LOT;
  const grossAmount = shares * cleanPrice;
  const feeRate = includeFees
    ? side === "BUY"
      ? DEFAULT_BUY_FEE_RATE
      : DEFAULT_SELL_FEE_RATE
    : 0;
  const feeAmount = Math.round(grossAmount * feeRate);
  const netAmount =
    side === "BUY" ? grossAmount + feeAmount : Math.max(0, grossAmount - feeAmount);

  return {
    lots: cleanLots,
    shares,
    price: cleanPrice,
    grossAmount,
    feeRate,
    feeAmount,
    netAmount,
  };
}
