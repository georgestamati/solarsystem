import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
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
    window.matchMedia = jest.fn().mockReturnValue({ matches: systemIsLight });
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

  it('follows the system until the user chooses', () => {
    const service = setup({ systemIsLight: true });
    expect(localStorage.getItem('theme')).toBeNull();

    service.toggle();
    TestBed.tick();
    expect(applied()).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    service.toggle();
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
