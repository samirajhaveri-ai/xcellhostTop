import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, NgZone, effect, inject, signal, untracked } from '@angular/core';
import { ChristmasSoundService } from '../core/christmas-sound.service';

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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private readonly sound = inject(ChristmasSoundService);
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
    effect(() => {
      if (!this.sound.flightRequest() || !this.enabled()) return;
      const animation = this.host.nativeElement.querySelector('.christmas-santa')?.getAnimations()[0];
      if (animation?.effect) {
        // Start a fresh pass once the visitor enables sound and the clip is ready.
        animation.currentTime = Number(animation.effect.getTiming().delay);
        animation.play();
        untracked(() => this.sound.sync(0));
      }
    });
    afterNextRender(() => {
      const window = this.document.defaultView;
      if (!window) return;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const syncMotion = () => {
        this.enabled.set(!reducedMotion.matches);
        this.sound.setVisualsEnabled(!reducedMotion.matches);
      };
      const syncVisibility = () => {
        this.pageHidden.set(this.document.hidden);
        if (this.document.hidden) this.sound.sync(null);
        else this.sound.onVisible();
      };
      syncMotion();
      syncVisibility();
      const startSound = (event: Event) => this.sound.onInteraction(event);
      this.document.addEventListener('mousedown', startSound, true);
      this.document.addEventListener('pointerup', startSound, true);
      this.document.addEventListener('touchend', startSound, true);
      this.document.addEventListener('click', startSound, true);
      this.document.addEventListener('keydown', startSound, true);
      reducedMotion.addEventListener('change', syncMotion);
      this.document.addEventListener('visibilitychange', syncVisibility);
      const timer = this.zone.runOutsideAngular(() => window.setInterval(() => this.syncSound(), 150));
      const stopSound = () => this.sound.sync(null);
      window.addEventListener('pagehide', stopSound);
      window.addEventListener('beforeprint', stopSound);
      this.destroyRef.onDestroy(() => {
        this.document.removeEventListener('mousedown', startSound, true);
        this.document.removeEventListener('pointerup', startSound, true);
        this.document.removeEventListener('touchend', startSound, true);
        this.document.removeEventListener('click', startSound, true);
        this.document.removeEventListener('keydown', startSound, true);
        window.clearInterval(timer);
        window.removeEventListener('pagehide', stopSound);
        window.removeEventListener('beforeprint', stopSound);
        this.sound.sync(null);
        reducedMotion.removeEventListener('change', syncMotion);
        this.document.removeEventListener('visibilitychange', syncVisibility);
      });
    });
  }

  private syncSound(): void {
    if (!this.enabled() || this.pageHidden() || !this.sound.enabled()) {
      this.sound.sync(null);
      return;
    }
    const santa = this.host.nativeElement.querySelector<HTMLElement>('.christmas-santa');
    const animation = santa?.getAnimations()[0];
    if (!santa || !animation?.effect || animation.playState !== 'running' || animation.currentTime === null) {
      this.sound.sync(null);
      return;
    }
    const timing = animation.effect.getTiming();
    const duration = Number(timing.duration);
    const elapsed = Number(animation.currentTime) - Number(timing.delay);
    // The first half of each CSS cycle is the visible sleigh pass.
    const phase = duration > 0 && elapsed >= 0 ? (elapsed % duration) / 1000 : -1;
    const visible = phase >= 0 && phase < duration / 2000 && Number(this.document.defaultView?.getComputedStyle(santa).opacity) > 0.01;
    this.sound.sync(visible ? phase : null);
  }
}
