import { DOCUMENT } from '@angular/common';
import { afterNextRender, DestroyRef, Injectable, inject, signal } from '@angular/core';
import { CURRENCY_STORAGE_KEY, DisplayCurrency, formatMoney, formatMoneyText, INR_PER_USD } from './currency-format';

@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly value = signal<DisplayCurrency>('INR');
  readonly selected = this.value.asReadonly();
  readonly inrPerUsd = INR_PER_USD;
  readonly rateDescription = `Display rate: US$1 = ₹${INR_PER_USD} (fixed reference)`;

  constructor() {
    afterNextRender(() => {
      const window = this.document.defaultView;
      try { if (window?.localStorage.getItem(CURRENCY_STORAGE_KEY) === 'USD') this.select('USD'); } catch { /* Session preference still works. */ }
      const storage = (event: StorageEvent): void => {
        if (event.key === CURRENCY_STORAGE_KEY) this.value.set(event.newValue === 'USD' ? 'USD' : 'INR');
      };
      window?.addEventListener('storage', storage);
      this.destroyRef.onDestroy(() => window?.removeEventListener('storage', storage));
    });
  }

  select(currency: DisplayCurrency): void {
    if (currency !== 'INR' && currency !== 'USD') return;
    this.value.set(currency);
    try { this.document.defaultView?.localStorage.setItem(CURRENCY_STORAGE_KEY, currency); } catch { /* Private mode. */ }
  }

  money(amount: number, source: DisplayCurrency = 'INR'): string {
    return formatMoney(amount, source, this.selected());
  }

  text(value: string): string { return formatMoneyText(value, this.selected()); }
}
