import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

/** One decorative layer above native pages and embedded supplied pages. */
@Component({
  selector: 'xh-christmas-effects',
  standalone: true,
  templateUrl: './christmas-effects.component.html',
  styleUrl: './christmas-effects.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[class.effects-paused]': 'pageHidden()',
  },
})
export class ChristmasEffectsComponent {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  readonly enabled = signal(false);
  readonly pageHidden = signal(false);

  // Stable positions avoid hydration differences and distribute snow evenly.
  readonly snowflakes = Array.from({ length: 50 }, (_, index) => ({
    id: index,
    left: (index * 73.13 + 7) % 100,
    size: 3 + (index % 4) * 1.8,
    duration: 9 + (index % 7),
    delay: -((index * 1.37) % 15),
    opacity: 0.4 + (index % 5) * 0.1,
    drift: ((index * 19) % 90) - 45,
  }));

  constructor() {
    afterNextRender(() => {
      const window = this.document.defaultView;
      if (!window) return;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const syncMotion = () => {
        this.enabled.set(!reducedMotion.matches);
      };
      const syncVisibility = () => {
        this.pageHidden.set(this.document.hidden);
      };
      syncMotion();
      syncVisibility();
      reducedMotion.addEventListener('change', syncMotion);
      this.document.addEventListener('visibilitychange', syncVisibility);
      this.destroyRef.onDestroy(() => {
        reducedMotion.removeEventListener('change', syncMotion);
        this.document.removeEventListener('visibilitychange', syncVisibility);
      });
    });
  }
}
