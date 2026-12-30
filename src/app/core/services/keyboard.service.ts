import { inject, Injectable, signal, DOCUMENT } from '@angular/core';
import { Router } from '@angular/router';
import { FullscreenService } from './fullscreen.service';
import { PlanetDataService } from './planet-data.service';

@Injectable({ providedIn: 'root' })
export class KeyboardService {
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);
  private readonly fullscreen = inject(FullscreenService);
  private readonly planets = inject(PlanetDataService).planets;

  /** Whether the search dialog is open. */
  readonly searchOpen = signal(false);
  /** Whether the keyboard help dialog is open. */
  readonly helpOpen = signal(false);

  constructor() {
    this.doc.addEventListener('keydown', (e: KeyboardEvent) => this.handleKey(e));
  }

  private handleKey(e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement).tagName;
    const inInput = tag === 'INPUT' || tag === 'TEXTAREA';
    const dialogOpen = this.doc.querySelector('dialog[open]') !== null;

    // Works inside the search field too, where it closes the dialog again.
    if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      this.searchOpen.update((open) => !open && !dialogOpen);
      return;
    }

    if (inInput) {
      return;
    }

    if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      this.helpOpen.update((open) => !open && !dialogOpen);
      return;
    }

    // An open dialog has the keyboard to itself; the browser closes it on Escape.
    // Combinations such as Alt+Left belong to the browser.
    if (dialogOpen || e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    // Lower case, because Caps Lock turns "f" into "F".
    switch (e.key.toLowerCase()) {
      case 'escape':
        void this.router.navigateByUrl('/galaxy');
        break;
      case 'arrowleft':
        this.openNeighbour(-1);
        break;
      case 'arrowright':
        this.openNeighbour(1);
        break;
      case 'f':
        this.fullscreen.toggle();
        break;
    }
  }

  /** On a planet's page, goes to the previous or next planet, wrapping around. */
  private openNeighbour(offset: 1 | -1): void {
    const names = this.planets().map(({ name }) => name);
    const index = names.indexOf(this.router.url.slice(1));
    if (index !== -1) {
      void this.router.navigateByUrl(`/${names.at((index + offset) % names.length)}`);
    }
  }
}
