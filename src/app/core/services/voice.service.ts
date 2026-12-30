import { computed, effect, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { PLANET_NAMES } from '../utils/planet-names';
import { isPrerendering } from '../utils/prerendering';
import { urlPath } from '../utils/url';
import { SpeechService } from './speech.service';

/** What a planet's page can be told to do. */
export type VoiceCommand =
  { type: 'tab'; tab: 'profile' | 'intro' | 'description' } | { type: 'gallery' };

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

type SpeechGlobal = typeof globalThis & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

/** Browsers end a session after a pause; the delay keeps a failing one from spinning. */
const RESTART_DELAY_MS = 300;

const COMMANDS: Array<[string, VoiceCommand]> = [
  ['profile', { type: 'tab', tab: 'profile' }],
  ['introduction', { type: 'tab', tab: 'intro' }],
  ['description', { type: 'tab', tab: 'description' }],
  ['gallery', { type: 'gallery' }],
];

/** Why listening ended, by the error codes of the Web Speech API. */
const FAILURES: Record<string, string> = {
  'not-allowed': 'Voice commands need the microphone. Allow it in the settings of your browser.',
  'service-not-allowed': 'This browser does not allow voice commands.',
  'audio-capture': 'Voice commands need a microphone, and none was found.',
  network: 'Voice commands need an internet connection.',
};

/** Turns speech into commands, but only after the user has switched it on. */
@Service()
export class VoiceService {
  private readonly router = inject(Router);
  private readonly speech = inject(SpeechService);
  private readonly recognition = this.createRecognition();
  private readonly commands = new Subject<VoiceCommand>();
  private readonly listening = signal(false);
  /** Paused while the app reads a text aloud, or it would obey its own voice. */
  private readonly active = computed(() => this.listening() && !this.speech.isSpeaking());
  private aborting = false;

  readonly commands$ = this.commands.asObservable();
  readonly isSupported = this.recognition !== null || isPrerendering();
  readonly isListening = this.listening.asReadonly();
  /** Why listening ended by itself, until the user dismisses it or tries again. */
  readonly failure = signal<string | undefined>(undefined);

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
      this.failure.set(undefined);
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
    const { SpeechRecognition, webkitSpeechRecognition } = globalThis as SpeechGlobal;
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
        void this.handleTranscript(transcript.toLowerCase());
      }
    };
    recognition.onerror = ({ error }) => {
      // Silence is fine. Anything else lasts: the microphone was refused, for example,
      // or another tab took over ("aborted", unless this service did it).
      if (error !== 'no-speech' && !(error === 'aborted' && this.aborting)) {
        this.listening.set(false);
        this.failure.set(FAILURES[error] ?? 'Voice commands have stopped.');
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

  private async handleTranscript(text: string): Promise<void> {
    const words = new Set(text.split(/\W+/));
    const planet = PLANET_NAMES.find((name) => words.has(name));
    const command = COMMANDS.find(([keyword]) => words.has(keyword))?.[1];

    if (!command) {
      // "From Mars back to the galaxy" is about the galaxy, but "back to Mars" about Mars.
      if (words.has('galaxy') || words.has('home')) {
        await this.router.navigateByUrl('/galaxy');
      } else if (planet) {
        await this.router.navigateByUrl(`/${planet}`);
      } else if (words.has('back')) {
        await this.router.navigateByUrl('/galaxy');
      }
      return;
    }

    if (planet) {
      await this.router.navigateByUrl(`/${planet}`);
      if (urlPath(this.router.url) !== planet) {
        return; // The user has gone elsewhere in the meantime.
      }
    }
    this.commands.next(command);
  }
}
