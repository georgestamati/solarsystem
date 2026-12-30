import { inject, Service, signal, DOCUMENT } from '@angular/core';
import { Router } from '@angular/router';
import { FullscreenService } from './fullscreen.service';
import { PLANET_NAMES } from '../utils/planet-names';
import { readPreference, writePreference } from '../utils/storage';
import { urlPath } from '../utils/url';

const STORAGE_KEY = 'single-key-shortcuts';

@Service()
export class KeyboardService {
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);
  private readonly fullscreen = inject(FullscreenService);

  /** Whether the search dialog is open. */
  readonly searchOpen = signal(false);
  /** Whether the keyboard help dialog is open. */
  readonly helpOpen = signal(false);

  private readonly singleKeys = signal(readPreference(STORAGE_KEY) !== 'off');
  /**
   * Whether "?" and "F" work. Speech input can press them by accident, so they can be
   * switched off (WCAG 2.1.4).
   */
  readonly singleKeysEnabled = this.singleKeys.asReadonly();

  constructor() {
    // On the window, so that components can handle a key at the document first.
    this.doc.defaultView?.addEventListener('keydown', (e) => this.handleKey(e));
  }

  isDialogOpen(): boolean {
    return this.doc.querySelector('mat-dialog-container') !== null;
  }

  toggleSingleKeys(): void {
    this.singleKeys.update((enabled) => !enabled);
    writePreference(STORAGE_KEY, this.singleKeys() ? 'on' : 'off');
  }

  private handleKey(e: KeyboardEvent): void {
    if (e.defaultPrevented) {
      return;
    }
    const targetMatches = (selector: string): boolean =>
      e.target instanceof Element && e.target.matches(selector);
    const dialogOpen = this.isDialogOpen();

    // Works inside the search field too, where it closes the dialog again.
    if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) {
        this.searchOpen.update((open) => !open && !dialogOpen);
      }
      return;
    }

    // Combinations such as Alt+Left belong to the browser.
    const isTyping = targetMatches('input:not([type=checkbox], [type=range]), textarea');
    if (isTyping || e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      // A slider uses them too, and with Shift they extend a selection of text.
      if (!e.shiftKey && !dialogOpen && !targetMatches('input')) {
        this.openNeighbour(e.key === 'ArrowLeft' ? -1 : 1);
      }
      return;
    }

    // Holding one of the other keys down counts once, or it would switch on and off.
    if (e.repeat) {
      return;
    }

    if (e.key === '?' && this.singleKeys()) {
      this.helpOpen.update((open) => !open && !dialogOpen);
    } else if (dialogOpen) {
      // An open dialog has the keyboard to itself; it closes itself on Escape.
    } else if (e.key === 'Escape') {
      void this.router.navigateByUrl('/galaxy');
    } else if (e.key.toLowerCase() === 'f' && this.singleKeys()) {
      // Lower case, because Caps Lock turns "f" into "F".
      this.fullscreen.toggle();
    }
  }

  /** On a planet's page, goes to the previous or next planet, wrapping around. */
  private openNeighbour(offset: 1 | -1): void {
    const index = PLANET_NAMES.indexOf(urlPath(this.router.url));
    if (index !== -1) {
      const name = PLANET_NAMES.at((index + offset) % PLANET_NAMES.length);
      void this.router.navigateByUrl(`/${name}`);
    }
  }
}
