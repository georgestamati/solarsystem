import { Injectable, signal } from '@angular/core';

/** Reads texts aloud, one at a time. */
@Injectable({ providedIn: 'root' })
export class SpeechService {
  /** Missing in some browsers and web views. */
  private readonly synthesis = (window as Partial<Window>).speechSynthesis;
  private readonly speaking = signal(false);
  private current: SpeechSynthesisUtterance | null = null;

  readonly isSupported = this.synthesis !== undefined;
  readonly isSpeaking = this.speaking.asReadonly();

  speak(text: string): void {
    if (!this.synthesis) {
      return;
    }
    this.stop();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.onend = utterance.onerror = () => {
      // A cancelled text reports its end only after the next one has started.
      if (this.current === utterance) {
        this.current = null;
        this.speaking.set(false);
      }
    };
    this.current = utterance;
    this.speaking.set(true);
    this.synthesis.speak(utterance);
  }

  stop(): void {
    this.current = null;
    this.speaking.set(false);
    this.synthesis?.cancel();
  }
}
