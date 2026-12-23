import { Injectable, computed, inject, signal } from '@angular/core';
import { CurrencyService } from './currency.service';
import { DisplayCurrency, formatMoney, formatMoneyText, singleMoneyPrice } from './currency-format';

export interface CartLine {
  name: string;
  price: string;
  qty: number;
  pricing?: CartPricing;
}

export interface CartPricing {
  unitAmount: number;
  currency: string;
  locale: string;
  suffix: string;
  prefix?: string;
  domain?: { name: string; type: 'register' | 'transfer'; register: number; renew: number; tld: string };
}

const STORAGE_KEY = 'xh_cart_v1';

/**
 * The quote cart. Unlike the original draft this persists to localStorage,
 * so a customer who reloads mid-quote does not lose their selection.
 */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly currency = inject(CurrencyService);
  private readonly _lines = signal<CartLine[]>(this.restore());
  private readonly _open = signal(false);
  private readonly _checkout = signal(false);

  readonly lines = this._lines.asReadonly();
  readonly isOpen = this._open.asReadonly();
  readonly showCheckout = this._checkout.asReadonly();
  readonly count = computed(() => this._lines().reduce((a, l) => a + l.qty, 0));
  readonly isEmpty = computed(() => this._lines().length === 0);

  add(name: string, price: string, quantity = 1, pricing?: CartPricing): void {
    const amount = Math.max(1, Math.trunc(quantity) || 1);
    this._lines.update((ls) => {
      const hit = ls.find((l) => l.name === name);
      if (hit && pricing?.domain) return ls;
      if (hit) return ls.map((l) => (l === hit ? { ...l, price, pricing: pricing ?? l.pricing, qty: l.qty + amount } : l));
      return [...ls, { name, price, qty: amount, pricing }];
    });
    this.persist();
  }

  setQty(name: string, qty: number): void {
    const domain = this._lines().find(l => l.name === name)?.pricing?.domain;
    if (domain && qty > 0) qty = Math.min(domain.type === 'transfer' ? 1 : 10, Math.max(1, Math.trunc(qty) || 1));
    this._lines.update((ls) =>
      qty <= 0 ? ls.filter((l) => l.name !== name) : ls.map((l) => (l.name === name ? { ...l, qty } : l))
    );
    this.persist();
  }

  remove(name: string): void {
    this._lines.update((ls) => ls.filter((l) => l.name !== name));
    this.persist();
  }

  clear(): void {
    this._lines.set([]);
    this._checkout.set(false);
    this.persist();
  }

  open(): void { this._open.set(true); }
  close(): void { this._open.set(false); this._checkout.set(false); }
  toCheckout(): void { this._checkout.set(true); }
  backToCart(): void { this._checkout.set(false); }

  displayPrice(line: CartLine, target: DisplayCurrency = this.currency.selected()): string {
    const pricing: CartPricing | undefined = line.pricing ?? singleMoneyPrice(line.price);
    if (!pricing || !Number.isFinite(pricing.unitAmount)) return formatMoneyText(line.price || 'Quote on request', target);
    const total = pricing.domain?.type === 'register'
      ? pricing.unitAmount + pricing.domain.renew * (line.qty - 1)
      : pricing.unitAmount * line.qty;
    if (pricing.currency === 'INR' || pricing.currency === 'USD') {
      return `${pricing.prefix || ''}${formatMoney(total, pricing.currency, target)}${pricing.suffix}`;
    }
    return `${new Intl.NumberFormat(pricing.locale, {
      style: 'currency', currency: pricing.currency, maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(total)}${pricing.suffix}`;
  }

  /** Preserve the original quoted currency for the existing estimate integration. */
  basePrice(line: CartLine): string {
    const currency = (line.pricing ?? singleMoneyPrice(line.price))?.currency;
    return currency === 'INR' || currency === 'USD' ? this.displayPrice(line, currency) : line.price;
  }

  /** Plain-text summary used by the WhatsApp and email handoffs. */
  summary(): string {
    return this._lines().map((l) => `• ${l.name} × ${l.qty} (${this.displayPrice(l)})`).join('\n');
  }

  private persist(): void {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this._lines())); } catch { /* private mode */ }
  }

  private restore(): CartLine[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const v = raw ? JSON.parse(raw) : [];
      return Array.isArray(v) ? v.filter((l) => l && typeof l.name === 'string') : [];
    } catch { return []; }
  }
}
