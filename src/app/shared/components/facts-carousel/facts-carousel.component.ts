import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { MotionService } from '../../../core/services/motion.service';
import { IconComponent } from '../icon/icon.component';

const INTERVAL_MS = 5000;

@Component({
  selector: 'app-facts-carousel',
  imports: [IconComponent],
  templateUrl: './facts-carousel.component.html',
  styleUrl: './facts-carousel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FactsCarouselComponent {
  readonly facts = input<string[]>([]);

  /** Starts over with the facts of another planet. */
  protected readonly index = linkedSignal({ source: this.facts, computation: () => 0 });

  /** The user's choice; starts off for those who prefer less motion. */
  protected readonly isPlaying = signal(!inject(MotionService).isReduced());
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
