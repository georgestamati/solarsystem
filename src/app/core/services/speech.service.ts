import { Service, signal } from '@angular/core';

/** Reads texts aloud, one at a time. */
@Service()
export class SpeechService {
  /** Missing in some browsers and web views. */
  private readonly synthesis = (globalThis as Partial<Pick<Window, 'speechSynthesis'>>)
    .speechSynthesis;
  private readonly speaking = signal(false);
  /** Identifies the current text; late events of a cancelled one are ignored. */
  private session: object | null = null;

  readonly isSupported = this.synthesis !== undefined;
  readonly isSpeaking = this.speaking.asReadonly();

  speak(text: string): void {
    if (!this.synthesis) {
      return;
    }
    this.stop();

    const session = {};
    const finish = () => {
      if (this.session === session) {
        this.stop();
      }
    };
    this.session = session;
    this.speaking.set(true);

    // Sentence by sentence: Chrome cuts off long utterances without reporting an end.
    const utterances = text
      .trim()
      .split(/(?<=[.!?])\s+/)
      .map((sentence) => new SpeechSynthesisUtterance(sentence));
    for (const utterance of utterances) {
      utterance.lang = 'en-US';
      // stop() also drops the sentences that are still queued.
      utterance.onerror = finish;
      utterance.onend = () => {
        if (utterance === utterances.at(-1)) {
          finish();
        }
      };
      this.synthesis.speak(utterance);
    }
  }

  stop(): void {
    this.session = null;
    this.speaking.set(false);
    this.synthesis?.cancel();
  }
}
