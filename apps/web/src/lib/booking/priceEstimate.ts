import type { PriceList } from '@autosearch/cms/payload-types';

export type PriceLine = {
  label: string;
  amount: number;
  currency: 'uah' | 'usd';
  from?: boolean;
};

function groups(priceList: PriceList | null | undefined) {
  return priceList?.groups ?? [];
}

const ORIGIN_MATCHERS: Record<string, RegExp> = {
  usa: /сша|usa|united\s*states|америк/i,
  korea: /коре|korea/i,
  europe: /європ|europe/i,
};

/** Regional import sheet matching a booking origin (`usa` | `korea` | `europe`). */
export function originGroup(priceList: PriceList | null | undefined, origin: string) {
  const key = origin.trim().toLowerCase();
  const matcher = ORIGIN_MATCHERS[key];
  if (!matcher) return null;
  return (
    groups(priceList).find((group) => {
      const title = group.title ?? '';
      const rowLabel = group.rows?.[0]?.label ?? '';
      return matcher.test(title) || matcher.test(rowLabel);
    }) ?? null
  );
}

/** Flat regional import fee when an origin (`usa` | `korea` | `europe`) is selected. */
export function estimateTurnkeyFee(
  priceList: PriceList | null | undefined,
  origin: string,
): PriceLine | null {
  if (!origin.trim()) return null;
  const group = originGroup(priceList, origin);
  const row = group?.rows?.[0];
  if (!row || row.amount == null || !row.currency) return null;
  return {
    label: group?.title || row.label,
    amount: row.amount,
    currency: row.currency,
    from: Boolean(row.from),
  };
}

export function formatMoney(amount: number, currency: string, from?: boolean): string {
  const formatted = new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 0,
  }).format(amount);
  const code = currency.toUpperCase();
  const prefix = from ? 'від ' : '';
  return `${prefix}${formatted} ${code}`;
}

export function formatBudgetInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function parseBudgetInput(formatted: string): number {
  const digits = formatted.replace(/[^\d]/g, '');
  if (!digits) return NaN;
  return Number(digits);
}
