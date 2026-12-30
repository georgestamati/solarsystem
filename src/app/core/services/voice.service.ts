import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export interface VoiceCommand {
  type: 'sidebar' | 'gallery' | 'home' | 'navigate';
  payload?: string;
}

/** The part of the Web Speech API used here; TypeScript's DOM lib does not ship it. */
interface SpeechRecognitionLike {
  continuous: boolean;
  lang: string;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  start(): void;
  stop(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

/**
 * Thin wrapper around Web Speech API SpeechRecognition.
 * Emits VoiceCommand events on commands$. Silently no-ops when unavailable.
 */
@Injectable({ providedIn: 'root' })
export class VoiceService {
  readonly commands$ = new Subject<VoiceCommand>();

  private recognition: SpeechRecognitionLike | null = null;
  private running = false;

  private getRecognition(): SpeechRecognitionLike | null {
    if (this.recognition) {
      return this.recognition;
    }
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      return null;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.lang = 'en-US';
    recognition.onresult = ({ results }) => {
      const transcript = results[results.length - 1]?.[0]?.transcript;
      if (transcript) {
        this.handleTranscript(transcript.trim().toLowerCase());
      }
    };
    this.recognition = recognition;
    return recognition;
  }

  start(): void {
    const r = this.getRecognition();
    if (!r || this.running) {
      return;
    }
    try {
      r.start();
      this.running = true;
    } catch {
      /* already started */
    }
  }

  stop(): void {
    if (!this.recognition || !this.running) {
      return;
    }
    try {
      this.recognition.stop();
      this.running = false;
    } catch {
      /* already stopped */
    }
  }

  private handleTranscript(text: string): void {
    if (text.includes('profile')) {
      this.commands$.next({ type: 'sidebar', payload: 'profile' });
      return;
    }
    if (text.includes('introduction')) {
      this.commands$.next({ type: 'sidebar', payload: 'intro' });
      return;
    }
    if (text.includes('description')) {
      this.commands$.next({ type: 'sidebar', payload: 'description' });
      return;
    }
    if (text.includes('gallery')) {
      this.commands$.next({ type: 'gallery' });
      return;
    }
    if (text.includes('home') || text.includes('back')) {
      this.commands$.next({ type: 'home' });
      return;
    }
    const planets = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
    for (const p of planets) {
      if (text.includes(p)) {
        this.commands$.next({ type: 'navigate', payload: p });
        return;
      }
    }
  }
}
