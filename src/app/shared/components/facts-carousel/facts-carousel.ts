import { Component, computed, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatCard } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MotionService } from '../../../core/services/motion.service';

const INTERVAL_MS = 5000;

@Component({
  selector: 'app-facts-carousel',
  imports: [MatCard, MatIcon, MatIconButton],
  templateUrl: './facts-carousel.html',
  styleUrl: './facts-carousel.scss',
})
export class FactsCarousel {
  readonly facts = input<string[]>([]);

  /** Starts over with the facts of another planet. */
  protected readonly index = linkedSignal({ source: this.facts, computation: () => 0 });

  private readonly motion = inject(MotionService);
  /** Starts and stops with all other motion, unless the user decides otherwise. */
  protected readonly isPlaying = linkedSignal(() => !this.motion.isReduced());
  /** The pointer or the keyboard focus is on the card, so someone may be reading it. */
  protected readonly isHovered = signal(false);
  protected readonly isFocused = signal(false);

  protected readonly isRotating = computed(
    () => this.isPlaying() && !this.isHovered() && !this.isFocused() && this.facts().length > 1,
  );

  constructor() {
    effect((onCleanup) => {
      if (this.isRotating()) {
        this.index(); // every fact gets the full time, also after a manual change
        const timer = setTimeout(() => this.step(1), INTERVAL_MS);
        onCleanup(() => clearTimeout(timer));
      }
    });
  }

  protected togglePlaying(): void {
    this.isPlaying.update((playing) => !playing);
    // Pressing Play counts, although the pointer or the focus is still on the button.
    this.isHovered.set(false);
    this.isFocused.set(false);
  }

  protected onFocus(event: Event): void {
    // A button clicked with the mouse keeps the focus long after the user has moved on.
    this.isFocused.set((event.target as Element).matches(':focus-visible'));
  }

  protected step(offset: 1 | -1): void {
    const { length } = this.facts();
    this.index.update((index) => (index + offset + length) % length);
  }
}
