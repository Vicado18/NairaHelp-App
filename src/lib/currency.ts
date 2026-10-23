export function formatNaira(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return '₦0';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '₦0';
  return `₦${Math.round(num).toLocaleString('en-NG')}`;
}

export const NIGERIAN_BANKS = [
  'Access Bank',
  'Guaranty Trust Bank (GTB)',
  'Zenith Bank',
  'United Bank for Africa (UBA)',
  'First Bank of Nigeria',
  'Fidelity Bank',
  'Stanbic IBTC Bank',
  'Kuda Bank',
  'OPay',
  'Palmpay',
  'Moniepoint Microfinance Bank',
  'Sterling Bank',
  'Union Bank',
  'Wema Bank / ALAT',
];

export const PORT_HARCOURT_AREAS = [
  'Peter Odili Road',
  'Old GRA',
  'GRA Phase 2',
  'Trans-Amadi Industrial Layout',
  'D-Line',
  'Rumuola',
  'Woji',
  'Ada George',
  'Choba (Uniport Axis)',
  'Rumuokoro',
  'Stadium Road',
  'Rumuibekwe',
  'Alakahia',
  'Aggrey Road (Town)',
  'Oil Mill / Elelenwo',
];
