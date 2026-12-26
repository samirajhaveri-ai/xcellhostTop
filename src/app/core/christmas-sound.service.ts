import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** User-enabled audio, shared across routes and synchronized by the Santa layer. */
@Injectable({ providedIn: 'root' })
export class ChristmasSoundService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private audio?: HTMLAudioElement;
  private request = 0;
  private unlocking = false;
  private starting = false;
  private phase: number | null = null;
  readonly available = signal(false);
  readonly enabled = signal(false);
  readonly loading = signal(false);
  readonly playing = signal(false);
  readonly failed = signal(false);
  readonly flightRequest = signal(0);

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.disable();
      this.audio?.removeAttribute('src');
      this.audio?.load();
    });
  }

  setVisualsEnabled(value: boolean): void {
    this.available.set(value);
    if (!value) this.disable();
  }

  toggle(): void {
    if (this.enabled()) this.disable();
    else void this.enable();
  }

  private async enable(): Promise<void> {
    if (!this.available()) return;
    const request = ++this.request;
    const audio = this.audio ??= this.document.createElement('audio');
    if (!audio.getAttribute('src')) {
      audio.src = '/assets/audio/santa-sleigh-bells.wav';
      audio.preload = 'none';
      audio.volume = 0.55;
    }
    this.failed.set(false);
    this.enabled.set(true);
    this.loading.set(true);
    this.unlocking = true;
    audio.currentTime = 0;
    try {
      // play() must be invoked directly from the sound button's user gesture.
      await audio.play();
      if (request !== this.request || !this.enabled()) return;
      this.playing.set(true);
      this.flightRequest.update(value => value + 1);
    } catch {
      if (request === this.request) {
        this.enabled.set(false);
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
    this.phase = phase;
    const audio = this.audio;
    if (!audio || !this.enabled() || this.unlocking) return;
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
      if (!this.enabled() || this.phase === null) audio.pause();
      this.playing.set(!audio.paused);
    }).catch(error => {
      if (request === this.request && error?.name !== 'AbortError') {
        this.enabled.set(false);
        this.playing.set(false);
        this.failed.set(true);
      }
    }).finally(() => { this.starting = false; });
  }

  private disable(): void {
    ++this.request;
    this.enabled.set(false);
    this.loading.set(false);
    this.playing.set(false);
    this.unlocking = false;
    this.phase = null;
    this.audio?.pause();
  }
}
