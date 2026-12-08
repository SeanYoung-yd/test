import Decimal from 'decimal.js';

export interface AmountBreakdown {
  netAmount: string;
  taxAmount: string;
}

export function calcAmounts(planAmount: string, taxRate: string): AmountBreakdown {
  if (!planAmount) return { netAmount: '0.00', taxAmount: '0.00' };
  try {
    const amount = new Decimal(planAmount);
    const rate = new Decimal(taxRate || '0');
    const net = amount.div(rate.plus(1)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const tax = amount.minus(net);
    return { netAmount: net.toFixed(2), taxAmount: tax.toFixed(2) };
  } catch {
    return { netAmount: '0.00', taxAmount: '0.00' };
  }
}

export function formatMoney(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const numeric = new Decimal(value);
  return numeric.toNumber().toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function sumMoney(values: Array<string | number>): string {
  return values.reduce<Decimal>((acc, value) => acc.plus(new Decimal(value || 0)), new Decimal(0)).toFixed(2);
}

export function toRatioPercent(ratio: string | null | undefined): string {
  if (!ratio) return '—';
  return `${new Decimal(ratio).times(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2)}%`;
}

export function isRatioComplete(ratio: string): boolean {
  return new Decimal(ratio || '0').gte(1);
}

export function subtractMoney(plan: string, cumulative: string): string {
  return new Decimal(plan || 0).minus(new Decimal(cumulative || 0)).toFixed(2);
}
