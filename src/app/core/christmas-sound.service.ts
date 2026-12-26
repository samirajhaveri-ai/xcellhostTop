import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** Default-on audio, shared across routes and synchronized by the Santa layer. */
@Injectable({ providedIn: 'root' })
export class ChristmasSoundService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private audio?: HTMLAudioElement;
  private request = 0;
  private unlocking = false;
  private starting = false;
  private retryOnNextPass = false;
  readonly waitingForGesture = signal(false);
  private muted = false;
  private readonly muteKey = 'xh.christmas.muted';
  private phase: number | null = null;
  readonly available = signal(false);
  readonly enabled = signal(false);
  readonly loading = signal(false);
  readonly playing = signal(false);
  readonly failed = signal(false);
  readonly flightRequest = signal(0);

  constructor() {
    try {
      this.muted = this.document.defaultView?.localStorage.getItem(this.muteKey) === 'true';
    } catch { /* Storage may be unavailable in private browsing. */ }
    this.destroyRef.onDestroy(() => {
      this.disable();
      this.audio?.removeAttribute('src');
      this.audio?.load();
    });
  }

  setVisualsEnabled(value: boolean): void {
    this.available.set(value);
    if (!value) this.disable();
    else if (!this.muted) {
      this.enabled.set(true);
      if (!this.document.hidden) void this.enable();
    }
  }

  onVisible(): void {
    if (this.available() && !this.muted && !this.unlocking && !this.flightRequest()) void this.enable();
  }

  toggle(): void {
    // A blocked play attempt leaves sound enabled but silent. Let the first
    // speaker click start playback without saving an unintended mute.
    if (this.waitingForGesture()) {
      if (!this.unlocking) void this.enable();
      return;
    }
    this.muted = this.enabled();
    try {
      this.document.defaultView?.localStorage.setItem(this.muteKey, String(this.muted));
    } catch { /* Keep the selection for this page when storage is blocked. */ }
    if (this.muted) this.disable();
    else void this.enable();
  }

  onInteraction(event: Event): void {
    if (!this.waitingForGesture() || this.document.hidden || this.unlocking) return;
    if ((event.target as Element | null)?.closest?.('.ub2-christmas-sound')) return;
    void this.enable();
  }

  private async enable(): Promise<void> {
    if (!this.available()) return;
    const request = ++this.request;
    const audio = this.audio ??= this.document.createElement('audio');
    if (!audio.getAttribute('src')) {
      audio.src = '/assets/audio/santa-jingle.wav';
      audio.preload = 'auto';
      audio.volume = 0.55;
    }
    this.failed.set(false);
    this.enabled.set(true);
    this.loading.set(true);
    this.unlocking = true;
    audio.currentTime = 0;
    try {
      await audio.play();
      if (request !== this.request || !this.enabled()) return;
      this.waitingForGesture.set(false);
      if (this.document.hidden) {
        audio.pause();
        return;
      }
      this.playing.set(true);
      this.flightRequest.update(value => value + 1);
    } catch (error) {
      if (request === this.request) {
        if (error instanceof DOMException && error.name === 'NotAllowedError') {
          this.waitForInteraction();
          return;
        }
        this.enabled.set(false);
        this.waitingForGesture.set(false);
        this.failed.set(true);
        this.playing.set(false);
      }
    } finally {
      if (request === this.request) {
        this.unlocking = false;
        this.loading.set(false);
      }
    }
  }

  /** Seconds into the visible flight, or null while Santa is off screen. */
  sync(phase: number | null): void {
    const previousPhase = this.phase;
    this.phase = phase;
    const audio = this.audio;
    if (!audio || !this.enabled() || this.unlocking) return;
    if (this.waitingForGesture()) {
      // Permission can change between flights. Retry once at the next
      // entrance, without restarting the animation or polling play().
      if (phase === null && previousPhase !== null) this.retryOnNextPass = true;
      if (phase === null || !this.retryOnNextPass || this.document.hidden) return;
      this.retryOnNextPass = false;
    }
    if (phase === null || (Number.isFinite(audio.duration) && phase >= audio.duration - 0.04)) {
      audio.pause();
      this.playing.set(false);
      return;
    }
    if (Math.abs(audio.currentTime - phase) > 0.5) audio.currentTime = phase;
    if (!audio.paused || this.starting) return;
    const request = this.request;
    this.starting = true;
    void audio.play().then(() => {
      if (request !== this.request) return;
      this.waitingForGesture.set(false);
      if (!this.enabled() || this.phase === null) audio.pause();
      this.playing.set(!audio.paused);
    }).catch(error => {
      if (request === this.request && error?.name !== 'AbortError') {
        if (error?.name === 'NotAllowedError') {
          this.waitForInteraction();
          return;
        }
        this.enabled.set(false);
        this.playing.set(false);
        this.failed.set(true);
      }
    }).finally(() => { this.starting = false; });
  }

  private waitForInteraction(): void {
    this.retryOnNextPass = false;
    // Autoplay permission is separate from the visitor's sound preference.
    this.playing.set(false);
    this.waitingForGesture.set(true);
  }

  private disable(): void {
    this.retryOnNextPass = false;
    this.waitingForGesture.set(false);
    ++this.request;
    this.enabled.set(false);
    this.loading.set(false);
    this.playing.set(false);
    this.unlocking = false;
    this.phase = null;
    this.audio?.pause();
  }
}
