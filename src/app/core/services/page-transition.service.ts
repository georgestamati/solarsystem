import { Service } from '@angular/core';

/** Keeps hold of the animation between two pages, which is painted above everything else. */
@Service()
export class PageTransitionService {
  private current?: ViewTransition;

  start(transition: ViewTransition): void {
    this.current = transition;
  }

  /** Shows the new page at once. Does nothing when no animation is running. */
  skip(): void {
    this.current?.skipTransition();
  }
}
