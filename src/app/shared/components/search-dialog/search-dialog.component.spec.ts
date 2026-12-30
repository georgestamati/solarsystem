import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { type Moon, type Planet } from '../../../core/services/planet-data.service';
import { providePlanets } from '../../../core/services/testing';
import { SearchDialogComponent } from './search-dialog.component';

const moon = (name: string): Moon => ({
  name,
  description: {},
  pos: { top: '0', left: '0', scale: '1' },
});

const PLANETS: Planet[] = [
  // The data lists the planets as the Sun's moons.
  { name: 'sun', moons: [moon('mars'), moon('jupiter')] },
  { name: 'mars', moons: [moon('phobos'), moon('deimos')] },
  { name: 'jupiter', moons: [moon('io')] },
];

describe('SearchDialogComponent', () => {
  let fixture: ComponentFixture<SearchDialogComponent>;
  let host: HTMLElement;
  const searchOpen = signal(false);
  const navigateByUrl = jest.fn().mockResolvedValue(true);

  beforeEach(() => {
    navigateByUrl.mockClear();
    searchOpen.set(true);
    TestBed.configureTestingModule({
      providers: [
        providePlanets(PLANETS),
        { provide: KeyboardService, useValue: { searchOpen } },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    fixture = TestBed.createComponent(SearchDialogComponent);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const input = () => host.querySelector('input')!;
  const type = (text: string) => {
    input().value = text;
    input().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const press = (key: string) => {
    input().dispatchEvent(new KeyboardEvent('keydown', { key }));
    fixture.detectChanges();
  };
  const results = () =>
    [...host.querySelectorAll('[role="option"]')].map((option) =>
      option.textContent.trim().replace(/\s+/g, ' '),
    );
  const active = () => host.querySelector('[aria-selected="true"]');

  it('lists the planets before anything is typed', () => {
    expect(results()).toEqual(['Sun', 'Mars', 'Jupiter']);
  });

  it('finds each planet once, and not as a moon of the Sun', () => {
    type(' MARS ');
    expect(results()).toEqual(['Mars']);
  });

  it('finds moons and names their planet', () => {
    type('phob');
    expect(results()).toEqual(['Phobos Moon of Mars']);
  });

  it('says so when nothing matches', () => {
    type('pluto');
    expect(results()).toEqual([]);
    expect(host.querySelector('[role="status"]')?.textContent).toContain('No results');
    expect(input().getAttribute('aria-expanded')).toBe('false');

    press('ArrowDown');
    press('Enter');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('moves through the results with the arrow keys, wrapping around', () => {
    press('ArrowDown');
    expect(active()?.textContent).toContain('Mars');
    expect(input().getAttribute('aria-activedescendant')).toBe(active()?.id);
    press('ArrowUp');
    press('ArrowUp');
    expect(active()?.textContent).toContain('Jupiter');
  });

  it('goes back to the first result when the results change', () => {
    press('ArrowDown');
    type('i');
    expect(active()).toBe(host.querySelector('[role="option"]'));
  });

  it('opens the active result on Enter and closes', () => {
    type('io');
    press('Enter');
    expect(navigateByUrl).toHaveBeenCalledWith('/jupiter');
    expect(searchOpen()).toBe(false);
  });

  it('opens a result on click, after highlighting it on hover', () => {
    const option = host.querySelectorAll<HTMLElement>('[role="option"]')[1]!;
    option.dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(active()).toBe(option);
    option.click();
    expect(navigateByUrl).toHaveBeenCalledWith('/mars');
  });

  it('starts empty each time it opens', () => {
    type('io');
    searchOpen.set(false);
    fixture.detectChanges();
    searchOpen.set(true);
    fixture.detectChanges();
    expect(input().value).toBe('');
  });
});
