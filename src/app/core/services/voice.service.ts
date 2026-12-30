import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { PlanetDataService } from './planet-data.service';
import { SpeechService } from './speech.service';

export type VoiceCommand =
  | { type: 'tab'; tab: 'profile' | 'intro' | 'description' }
  | { type: 'gallery' }
  | { type: 'home' }
  | { type: 'navigate'; planet: string };

/** The part of the Web Speech API used here; TypeScript's DOM lib does not ship it. */
interface SpeechRecognitionLike {
  continuous: boolean;
  lang: string;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

/** Browsers end a session after a pause; the delay keeps a failing one from spinning. */
const RESTART_DELAY_MS = 300;

const KEYWORDS: Array<[string, VoiceCommand]> = [
  ['profile', { type: 'tab', tab: 'profile' }],
  ['introduction', { type: 'tab', tab: 'intro' }],
  ['description', { type: 'tab', tab: 'description' }],
  ['gallery', { type: 'gallery' }],
  ['home', { type: 'home' }],
  ['back', { type: 'home' }],
  ['galaxy', { type: 'home' }],
];

/** Turns speech into commands, but only after the user has switched it on. */
@Injectable({ providedIn: 'root' })
export class VoiceService {
  private readonly planets = inject(PlanetDataService).planets;
  private readonly speech = inject(SpeechService);
  private readonly recognition = this.createRecognition();
  private readonly commands = new Subject<VoiceCommand>();
  private readonly listening = signal(false);
  /** Paused while the app reads a text aloud, or it would obey its own voice. */
  private readonly active = computed(() => this.listening() && !this.speech.isSpeaking());
  private aborting = false;

  readonly commands$ = this.commands.asObservable();
  readonly isSupported = this.recognition !== null;
  readonly isListening = this.listening.asReadonly();

  constructor() {
    const { recognition } = this;
    if (recognition) {
      let started = false;
      effect(() => {
        if (this.active()) {
          started = true;
          this.start(recognition);
        } else if (started) {
          // Unlike stop(), this drops what has been heard so far.
          this.aborting = true;
          recognition.abort();
        }
      });
    }
  }

  toggle(): void {
    if (this.isSupported) {
      this.listening.update((listening) => !listening);
    }
  }

  private start(recognition: SpeechRecognitionLike): void {
    try {
      recognition.start();
      this.aborting = false;
    } catch {
      // The previous session has not ended yet; onend starts the next one.
    }
  }

  private createRecognition(): SpeechRecognitionLike | null {
    const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow;
    const Recognition = SpeechRecognition ?? webkitSpeechRecognition;
    if (!Recognition) {
      return null;
    }

    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.lang = 'en-US';
    recognition.onresult = ({ results }) => {
      const transcript = results[results.length - 1]?.[0]?.transcript;
      if (transcript && this.active()) {
        this.handleTranscript(transcript.toLowerCase());
      }
    };
    recognition.onerror = ({ error }) => {
      // Silence is fine. Anything else lasts: the microphone was refused, for example,
      // or another tab took over ("aborted", unless this service did it).
      if (error !== 'no-speech' && !(error === 'aborted' && this.aborting)) {
        this.listening.set(false);
      }
    };
    recognition.onend = () => {
      this.aborting = false;
      setTimeout(() => {
        if (this.active()) {
          this.start(recognition);
        }
      }, RESTART_DELAY_MS);
    };
    return recognition;
  }

  private handleTranscript(text: string): void {
    const command = KEYWORDS.find(([keyword]) => text.includes(keyword))?.[1];
    if (command) {
      this.commands.next(command);
      return;
    }
    const words = text.split(/\W+/);
    const planet = this.planets().find(({ name }) => words.includes(name));
    if (planet) {
      this.commands.next({ type: 'navigate', planet: planet.name });
    }
  }
}
