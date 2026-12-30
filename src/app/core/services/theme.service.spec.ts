import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { BAR_COLORS, ThemeService } from './theme.service';

describe('ThemeService', () => {
  let system: EventTarget & { matches: boolean };
  const switchSystem = (toLight: boolean) => {
    system.matches = toLight;
    system.dispatchEvent(new Event('change'));
    TestBed.tick();
  };
  const setup = ({
    stored,
    systemIsLight = false,
  }: {
    stored?: string;
    systemIsLight?: boolean;
  }) => {
    localStorage.clear();
    if (stored) {
      localStorage.setItem('theme', stored);
    }
    system = Object.assign(new EventTarget(), { matches: systemIsLight });
    window.matchMedia = vi.fn().mockReturnValue(system);
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  };
  const applied = () => document.documentElement.getAttribute('data-theme');

  it.each([
    { systemIsLight: true, theme: 'light' },
    { systemIsLight: false, theme: 'dark' },
    { stored: 'dark', systemIsLight: true, theme: 'dark' },
    { stored: 'light', systemIsLight: false, theme: 'light' },
    { stored: 'purple', systemIsLight: true, theme: 'light' },
  ])('starts with $theme for %o', ({ theme, ...options }) => {
    expect(setup(options).theme()).toBe(theme);
    expect(applied()).toBe(theme);
  });

  it('uses the same colours as everything else that sets them', () => {
    const read = (path: string) => readFileSync(join(process.cwd(), 'src', path), 'utf8');
    const { dark, light } = BAR_COLORS;
    const [darkToken, lightToken] = [...read('styles/_tokens.scss').matchAll(/--color-bg: (.+);/g)];
    expect([darkToken?.[1], lightToken?.[1]]).toEqual([dark.replace('#000000', '#000'), light]);
    expect(read('assets/preferences.js')).toContain(`'dark' ? '${dark}' : '${light}'`);
    expect(read('index.html')).toContain(`content="${dark}" media="(prefers-color-scheme: dark)"`);
    expect(read('index.html')).toContain(
      `content="${light}" media="(prefers-color-scheme: light)"`,
    );
  });

  it('gives the bars of the browser the colour of the theme', () => {
    const metas = ['dark', 'light'].map((scheme) => {
      const meta = document.head.appendChild(document.createElement('meta'));
      meta.name = 'theme-color';
      meta.media = `(prefers-color-scheme: ${scheme})`;
      return meta;
    });
    const service = setup({ stored: 'light' });
    expect(metas.map(({ content }) => content)).toEqual(['#e9eff7', '#e9eff7']);
    service.toggle();
    TestBed.tick();
    expect(metas.map(({ content }) => content)).toEqual(['#000000', '#000000']);
    metas.forEach((meta) => meta.remove());
  });

  it('follows the system until the user chooses', () => {
    const service = setup({ systemIsLight: false });
    switchSystem(true);
    expect(applied()).toBe('light');
    expect(localStorage.getItem('theme')).toBeNull();

    service.toggle();
    TestBed.tick();
    expect(applied()).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    switchSystem(false);
    switchSystem(true);
    expect(applied()).toBe('dark');

    service.toggle();
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
