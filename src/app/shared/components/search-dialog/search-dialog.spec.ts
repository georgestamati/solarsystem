import { signal, type WritableSignal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { type aBody, type BodyFixture, providePlanets } from '../../../../testing/planets';
import { SearchDialog } from './search-dialog';

const PLANETS: BodyFixture[] = [
  { name: 'sun', companions: [] },
  { name: 'mars', moons: [{ name: 'phobos' }, { name: 'deimos' }] },
  { name: 'jupiter', moons: [{ name: 'io' }] },
];

describe('SearchDialog', () => {
  let fixture: ComponentFixture<SearchDialog>;
  const searchOpen = signal(false);
  const navigate = vi.fn().mockResolvedValue(true);

  beforeEach(() => {
    navigate.mockClear();
    searchOpen.set(true);
    TestBed.configureTestingModule({
      providers: [
        providePlanets(PLANETS),
        { provide: KeyboardService, useValue: { searchOpen } },
        { provide: Router, useValue: { navigate } },
      ],
    });
    fixture = TestBed.createComponent(SearchDialog);
    fixture.detectChanges();
  });

  const dialog = () => document.querySelector<HTMLElement>('mat-dialog-container')!;
  const input = () => dialog().querySelector('input')!;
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
    [...dialog().querySelectorAll('[role="option"]')].map((option) =>
      option.textContent.trim().replace(/\s+/g, ' '),
    );
  const active = () => dialog().querySelector('[aria-selected="true"]');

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

  it('puts names that start with the text first', () => {
    type('i');
    expect(results()).toEqual(['Io Moon of Jupiter', 'Jupiter', 'Deimos Moon of Mars']);
  });

  it('says so when nothing matches', () => {
    type('pluto');
    expect(results()).toEqual([]);
    expect(dialog().querySelector('[role="status"]')?.textContent).toContain('No results');
    expect(input().getAttribute('aria-expanded')).toBe('false');

    press('ArrowDown');
    press('Enter');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('moves through the results with the arrow keys, wrapping around', () => {
    press('ArrowDown');
    expect(active()?.textContent).toContain('Mars');
    expect(input().getAttribute('aria-activedescendant')).toBe(active()?.id);
    press('ArrowUp');
    press('ArrowUp');
    expect(active()?.textContent).toContain('Jupiter');
  });

  it('scrolls the active result into view', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    press('ArrowUp');
    expect(scroll).toHaveBeenLastCalledWith({ block: 'nearest' });
    expect(scroll.mock.contexts.at(-1)).toBe(active());
  });

  it('does not claim that there are no results before the planets have loaded', () => {
    const data = TestBed.inject(PlanetDataService) as unknown as {
      planets: WritableSignal<Array<ReturnType<typeof aBody>>>;
      isLoading: WritableSignal<boolean>;
      error: WritableSignal<Error | undefined>;
    };
    const status = () => dialog().querySelector('[role="status"]')?.textContent;
    data.planets.set([]);
    data.isLoading.set(true);
    fixture.detectChanges();
    expect(status()).toContain('Loading');
    data.isLoading.set(false);
    data.error.set(new Error('offline'));
    fixture.detectChanges();
    expect(status()).toContain('could not be loaded');
  });

  it('goes back to the first result when the results change', () => {
    press('ArrowDown');
    type('i');
    expect(active()).toBe(dialog().querySelector('[role="option"]'));
  });

  it('opens the active result on Enter and closes', () => {
    type('io');
    press('Enter');
    expect(navigate).toHaveBeenCalledWith(['/jupiter'], {
      queryParams: { moon: 'io' },
      onSameUrlNavigation: 'reload',
    });
    expect(searchOpen()).toBe(false);
  });

  it('opens a result on click, after highlighting it on hover', () => {
    const option = dialog().querySelectorAll<HTMLElement>('[role="option"]')[1]!;
    // The list scrolls under a pointer that rests.
    option.dispatchEvent(new MouseEvent('mousemove'));
    fixture.detectChanges();
    expect(active()).not.toBe(option);

    const move = new MouseEvent('mousemove');
    Object.defineProperty(move, 'movementY', { value: 3 }); // unknown to jsdom
    option.dispatchEvent(move);
    fixture.detectChanges();
    expect(active()).toBe(option);
    option.click();
    expect(navigate).toHaveBeenCalledWith(['/mars'], expect.objectContaining({ queryParams: {} }));
  });

  it('starts empty each time it opens', async () => {
    type('io');
    searchOpen.set(false);
    fixture.detectChanges();
    await vi.waitFor(() => expect(dialog()).toBeNull());
    searchOpen.set(true);
    fixture.detectChanges();
    expect(input().value).toBe('');
  });
});
