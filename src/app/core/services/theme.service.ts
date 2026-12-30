import { DOCUMENT, effect, inject, Injectable, signal } from '@angular/core';
import { readPreference, writePreference } from '../utils/storage';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly current = signal(this.initialTheme());

  readonly theme = this.current.asReadonly();

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    effect(() => root.setAttribute('data-theme', this.current()));
  }

  /** Only an explicit choice is stored; until then the system setting decides on each visit. */
  toggle(): void {
    this.current.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
    writePreference(STORAGE_KEY, this.current());
  }

  private initialTheme(): Theme {
    const stored = readPreference(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
}
