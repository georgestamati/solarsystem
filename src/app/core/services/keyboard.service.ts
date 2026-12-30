import { inject, Injectable, signal, DOCUMENT } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

const PLANET_ORDER = [
  'sun',
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
];

@Injectable({ providedIn: 'root' })
export class KeyboardService {
  private readonly router = inject(Router);
  private readonly doc = inject(DOCUMENT);

  /** Whether the search dialog is open. */
  readonly searchOpen = signal(false);
  /** Whether the keyboard help dialog is open. */
  readonly helpOpen = signal(false);

  /** The current planet name extracted from the URL, or null. */
  readonly currentPlanet = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => {
        const url = e.urlAfterRedirects.slice(1);
        return PLANET_ORDER.includes(url) ? url : null;
      }),
    ),
    { initialValue: null as string | null },
  );

  constructor() {
    this.doc.addEventListener('keydown', (e: KeyboardEvent) => this.handleKey(e));
  }

  private handleKey(e: KeyboardEvent): void {
    const tag = (e.target as HTMLElement).tagName;
    const inInput = tag === 'INPUT' || tag === 'TEXTAREA';
    const dialogOpen = this.doc.querySelector('dialog[open]') !== null;

    // Works inside the search field too, where it closes the dialog again.
    if (e.key === 'k' && (e.ctrlKey || e.metaKey)) {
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
    if (dialogOpen) {
      return;
    }

    switch (e.key) {
      case 'Escape':
        void this.router.navigateByUrl('/galaxy');
        break;

      case 'ArrowLeft':
        this.navigatePrev();
        break;

      case 'ArrowRight':
        this.navigateNext();
        break;

      case 'f':
      case 'F':
        // Fullscreen: handled by FullscreenService directly in the template
        break;
    }
  }

  navigatePrev(): void {
    const cur = this.currentPlanet();
    if (!cur) {
      return;
    }
    const idx = PLANET_ORDER.indexOf(cur);
    const prev = PLANET_ORDER[idx > 0 ? idx - 1 : PLANET_ORDER.length - 1];
    void this.router.navigateByUrl(`/${prev}`);
  }

  navigateNext(): void {
    const cur = this.currentPlanet();
    if (!cur) {
      return;
    }
    const idx = PLANET_ORDER.indexOf(cur);
    const next = PLANET_ORDER[(idx + 1) % PLANET_ORDER.length];
    void this.router.navigateByUrl(`/${next}`);
  }
}
