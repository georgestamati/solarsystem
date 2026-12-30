import { DOCUMENT, inject, Service, signal } from '@angular/core';

@Service()
export class FullscreenService {
  private readonly doc = inject(DOCUMENT);
  private readonly state = signal(this.isActive());

  // Safari on iPhones does not know the property, whatever the type says.
  readonly isSupported = (this.doc.fullscreenEnabled as boolean | undefined) ?? false;
  readonly isFullscreen = this.state.asReadonly();

  constructor() {
    // The browser is the source of truth: the user can also leave with Escape,
    // and a request can be refused.
    this.doc.addEventListener('fullscreenchange', () => {
      this.state.set(this.isActive());
    });
  }

  toggle(): void {
    if (!this.isSupported) {
      return;
    }
    const change = this.isActive()
      ? this.doc.exitFullscreen()
      : this.doc.documentElement.requestFullscreen();
    change.catch(() => {
      /* refused by the browser */
    });
  }

  private isActive(): boolean {
    // Undefined, not null, in browsers without fullscreen
    return Boolean(this.doc.fullscreenElement);
  }
}
