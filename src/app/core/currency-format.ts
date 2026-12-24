export type DisplayCurrency = 'INR' | 'USD';

/** Fixed website display rate from the user's USD/INR reference, 24 December 2026. */
export const INR_PER_USD = 92.98;
export const CURRENCY_STORAGE_KEY = 'xh_display_currency_v1';
const SCALES: Readonly<Record<string, number>> = {
  'lakh crore': 1e12, crore: 1e7, crores: 1e7, cr: 1e7,
  lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, l: 1e5,
  million: 1e6, m: 1e6, billion: 1e9, b: 1e9, thousand: 1e3, k: 1e3,
};

export interface MoneyMatch {
  start: number;
  end: number;
  numberStart: number;
  amount: number;
  currency: DisplayCurrency;
}

export function moneyMatches(text: string): MoneyMatch[] {
  const pattern = /(?<![\w])((?:₹|INR\b|Rs\.?|US\$|USD\b|\$)\s*)(\d(?:[\d,]*\d)?(?:\.\d+)?)(?:\s*(lakh\s+crore|crores?|lakhs?|lacs?|cr\b|million\b|billion\b|thousand\b|l\b|k\b|m\b|b\b))?/gi;
  return Array.from(text.matchAll(pattern), (match): MoneyMatch => {
    const multiplier = SCALES[(match[3] || '').toLowerCase().replace(/\s+/g, ' ')] ?? 1;
    return {
      start: match.index!, end: match.index! + match[0].length,
      numberStart: match.index! + match[1].length,
      amount: Number(match[2].replaceAll(',', '')) * multiplier,
      currency: /^(?:US\$|USD|\$)/i.test(match[1]) ? 'USD' : 'INR',
    };
  }).filter(match => Number.isFinite(match.amount) && !(match.currency === 'USD' && /\b(?:AUD|CAD|NZD|SGD|HKD)\s*$/i.test(text.slice(0, match.start))));
}

export function convertMoney(amount: number, source: DisplayCurrency, target: DisplayCurrency): number {
  return source === target ? amount : source === 'INR' ? amount / INR_PER_USD : amount * INR_PER_USD;
}

export function currencyNumber(amount: number, target: DisplayCurrency): string {
  const magnitude = Math.abs(amount);
  const precision = magnitude > 0 && magnitude < 1 ? Math.min(10, Math.max(4, Math.ceil(-Math.log10(magnitude)) + 2)) : 2;
  return new Intl.NumberFormat(target === 'INR' ? 'en-IN' : 'en-US', {
    minimumFractionDigits: target === 'USD' ? 2 : 0, maximumFractionDigits: precision,
  }).format(amount);
}

export function formatMoney(amount: number, source: DisplayCurrency, target: DisplayCurrency): string {
  return (target === 'INR' ? '₹' : '$') + currencyNumber(convertMoney(amount, source, target), target);
}

export function formatMoneyText(text: string, target: DisplayCurrency): string {
  let result = text;
  for (const match of moneyMatches(text).reverse()) {
    if (match.currency === target) continue;
    result = result.slice(0, match.start) + formatMoney(match.amount, match.currency, target) + result.slice(match.end);
  }
  return result;
}

/** A single quoted amount can be multiplied safely; ranges and mixed fees stay descriptive. */
export function singleMoneyPrice(text: string): { unitAmount: number; currency: DisplayCurrency; locale: string; suffix: string; prefix: string } | undefined {
  const matches = moneyMatches(text);
  if (matches.length !== 1) return undefined;
  const match = matches[0], prefix = text.slice(0, match.start);
  const suffix = text.slice(match.end);
  if (!/^\s*(?:from\s+|starting\s+(?:at|from)\s+|approx\.?\s*)?$/i.test(prefix) || /^\s*[–—-]\s*\d/.test(suffix)) return undefined;
  return { unitAmount: match.amount, currency: match.currency, locale: match.currency === 'INR' ? 'en-IN' : 'en-US', suffix, prefix };
}
