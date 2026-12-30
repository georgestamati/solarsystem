import { Injectable, signal } from '@angular/core';

/** Whether the user has asked the system for less motion. Styles use the media query itself. */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly query = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly reduced = signal(this.query.matches);

  readonly isReduced = this.reduced.asReadonly();

  constructor() {
    this.query.addEventListener('change', ({ matches }) => this.reduced.set(matches));
  }
}
