import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CurrencyService } from '../core/currency.service';

@Component({
  selector: 'xh-currency-switch',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'data-currency-native': '', class: 'notranslate', translate: 'no' },
  template: `
    <div class="currency-switch" role="group" aria-label="Display currency" [title]="currency.rateDescription">
      <button type="button" data-currency="INR" [attr.aria-pressed]="currency.selected() === 'INR'" (click)="currency.select('INR')"><span aria-hidden="true">₹</span> INR</button>
      <button type="button" data-currency="USD" [attr.aria-pressed]="currency.selected() === 'USD'" (click)="currency.select('USD')"><span aria-hidden="true">$</span> USD</button>
    </div>
  `,
  styles: [`
    :host{display:inline-flex;flex:0 0 auto;vertical-align:middle}
    .currency-switch{display:inline-flex;gap:2px;padding:3px;border:1px solid #cddcf1;border-radius:9px;background:#edf3fc;white-space:nowrap}
    button{border:0;border-radius:6px;background:transparent;color:#263b5d;font-family:inherit;font-size:11px;font-weight:700;line-height:1.2;padding:6px 8px;min-height:27px;cursor:pointer;white-space:nowrap}
    button[aria-pressed="true"]{background:#1565d8;color:#fff;box-shadow:0 2px 5px #041e421a}
    button:focus-visible{outline:2px solid #ff8c1a;outline-offset:2px}
    :host-context(.utility) .currency-switch{background:#ffffff0d;border-color:#ffffff40}
    :host-context(.utility) button{color:#b9c9e2}
    :host-context(.utility) button[aria-pressed="true"]{color:#fff;background:#1565d8}
    @media(max-width:900px){button{min-height:44px;padding-inline:11px}}
  `],
})
export class CurrencySwitchComponent { readonly currency = inject(CurrencyService); }
