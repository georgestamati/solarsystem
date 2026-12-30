import { afterRenderEffect, DOCUMENT, inject, Service, signal } from '@angular/core';
import { mediaQuery } from '../utils/media-query';
import { readPreference, writePreference } from '../utils/storage';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'theme';

/** For the browser's own bars; the same as --color-bg. */
export const BAR_COLORS: Record<Theme, string> = { dark: '#000000', light: '#e9eff7' };

@Service()
export class ThemeService {
  private readonly systemIsLight = mediaQuery('(prefers-color-scheme: light)');
  private readonly current = signal(this.savedTheme() ?? this.systemTheme());

  readonly theme = this.current.asReadonly();

  constructor() {
    this.systemIsLight?.addEventListener('change', () => {
      if (!this.savedTheme()) {
        this.current.set(this.systemTheme());
      }
    });

    const doc = inject(DOCUMENT);
    // Not in prerendered pages, where preferences.js and the system setting decide.
    afterRenderEffect({
      write: () => {
        const theme = this.current();
        doc.documentElement.setAttribute('data-theme', theme);
        // One for each system setting; the choice made here goes for both.
        for (const meta of doc.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')) {
          meta.content = BAR_COLORS[theme];
        }
      },
    });
  }

  /** Only an explicit choice is stored; until then the theme follows the system setting. */
  toggle(): void {
    this.current.update((theme) => (theme === 'dark' ? 'light' : 'dark'));
    writePreference(STORAGE_KEY, this.current());
  }

  private savedTheme(): Theme | undefined {
    const saved = readPreference(STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : undefined;
  }

  private systemTheme(): Theme {
    return this.systemIsLight?.matches ? 'light' : 'dark';
  }
}
