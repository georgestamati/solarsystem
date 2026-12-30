import { computed, DOCUMENT, effect, inject, Service, signal } from '@angular/core';
import { mediaQuery } from '../utils/media-query';
import { readPreference, writePreference } from '../utils/storage';

const STORAGE_KEY = 'motion';

/** Whether things may move: up to the system setting and to the pause button. */
@Service()
export class MotionService {
  private readonly query = mediaQuery('(prefers-reduced-motion: reduce)');
  private readonly system = signal(this.query?.matches ?? false);
  private readonly paused = signal(readPreference(STORAGE_KEY) === 'paused');

  /** The user has asked the system for less motion. */
  readonly isReducedBySystem = this.system.asReadonly();
  /** The user has paused the animations of this app. */
  readonly isPaused = this.paused.asReadonly();
  readonly isReduced = computed(() => this.system() || this.paused());

  constructor() {
    this.query?.addEventListener('change', ({ matches }) => this.system.set(matches));

    // Styles know the system setting, but not the button.
    const root = inject(DOCUMENT).documentElement;
    effect(() => root.toggleAttribute('data-motion-paused', this.paused()));
  }

  togglePaused(): void {
    this.paused.update((paused) => !paused);
    writePreference(STORAGE_KEY, this.paused() ? 'paused' : 'running');
  }
}
