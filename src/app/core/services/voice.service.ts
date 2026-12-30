import { inject, Injectable, signal } from '@angular/core';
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
  stop(): void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

/** Errors after which listening again makes sense. Others, such as a denied permission, last. */
const PASSING_ERRORS = ['no-speech', 'aborted'];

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

  readonly commands$ = this.commands.asObservable();
  readonly isSupported = this.recognition !== null;
  readonly isListening = this.listening.asReadonly();

  toggle(): void {
    if (!this.recognition) {
      return;
    }
    if (this.listening()) {
      this.listening.set(false);
      this.recognition.stop();
    } else {
      this.listening.set(true);
      this.start(this.recognition);
    }
  }

  private start(recognition: SpeechRecognitionLike): void {
    try {
      recognition.start();
    } catch {
      // Still running: it has not finished stopping yet, and restarts when it ends.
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
      // Ignore the app's own voice while it reads a text aloud.
      if (transcript && !this.speech.isSpeaking()) {
        this.handleTranscript(transcript.toLowerCase());
      }
    };
    recognition.onerror = ({ error }) => {
      if (!PASSING_ERRORS.includes(error)) {
        this.listening.set(false);
      }
    };
    // Browsers stop listening after a pause.
    recognition.onend = () => {
      if (this.listening()) {
        this.start(recognition);
      }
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
