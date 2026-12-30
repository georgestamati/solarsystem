import { Injectable, signal } from '@angular/core';
import { readPreference, writePreference } from '../utils/storage';

const STORAGE_KEY = 'audio-muted';
const VOLUME = 0.09;

@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly muted = signal(readPreference(STORAGE_KEY) === 'true');
  /** Created on first use, because browsers block audio before the first click. */
  private context: AudioContext | null = null;

  readonly isMuted = this.muted.asReadonly();

  toggleMute(): void {
    this.muted.update((muted) => !muted);
    writePreference(STORAGE_KEY, String(this.muted()));
  }

  /** A short, soft click that falls from 440 to 220 Hz. */
  playClick(): void {
    if (this.muted() || typeof AudioContext === 'undefined') {
      return;
    }
    const context = (this.context ??= new AudioContext());
    if (context.state === 'suspended') {
      void context.resume();
    }

    const now = context.currentTime;
    const oscillator = context.createOscillator();
    oscillator.frequency.setValueAtTime(440, now);
    oscillator.frequency.exponentialRampToValueAtTime(220, now + 0.1);

    const gain = context.createGain();
    gain.gain.setValueAtTime(VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(now + 0.15);
  }
}
