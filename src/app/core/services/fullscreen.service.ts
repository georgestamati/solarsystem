import { DOCUMENT, inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class FullscreenService {
  private readonly doc = inject(DOCUMENT);
  private readonly state = signal(this.doc.fullscreenElement !== null);

  readonly isFullscreen = this.state.asReadonly();

  constructor() {
    // The browser is the source of truth: the user can also leave with Escape,
    // and a request can be refused.
    this.doc.addEventListener('fullscreenchange', () => {
      this.state.set(this.doc.fullscreenElement !== null);
    });
  }

  toggle(): void {
    const change = this.doc.fullscreenElement
      ? this.doc.exitFullscreen()
      : this.doc.documentElement.requestFullscreen();
    change.catch(() => {
      /* refused by the browser */
    });
  }
}
