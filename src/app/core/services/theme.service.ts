import { afterRenderEffect, DOCUMENT, inject, Service, signal } from '@angular/core';
import { mediaQuery } from '../utils/media-query';
import { readPreference, writePreference } from '../utils/storage';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'theme';

/** For the browser's own bars; the same as --color-bg. */
const BAR_COLORS: Record<Theme, string> = { dark: '#000000', light: '#e9eff7' };

@Service()
export class ThemeService {
  private readonly current = signal(this.initialTheme());

  readonly theme = this.current.asReadonly();

  constructor() {
    const doc = inject(DOCUMENT);
    // Not in prerendered pages, where preferences.js and the system setting decide.
    afterRenderEffect(() => {
      const theme = this.current();
      doc.documentElement.setAttribute('data-theme', theme);
      // One for each system setting; the choice made here goes for both.
      for (const meta of doc.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')) {
        meta.content = BAR_COLORS[theme];
      }
    });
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
    return mediaQuery('(prefers-color-scheme: light)')?.matches ? 'light' : 'dark';
  }
}
