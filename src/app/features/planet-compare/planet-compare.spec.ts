import { Location } from '@angular/common';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type BodyFixture, providePlanets } from '../../../testing/planets';
import { PlanetCompare } from './planet-compare';

const PLANETS: BodyFixture[] = [
  { name: 'sun', diameterKm: 1000, surfaceTemperatureC: 5500, companions: [] },
  { name: 'earth', diameterKm: 250, orbitDays: 365 },
  { name: 'mars', diameterKm: 125 },
  { name: 'venus' },
];

describe('PlanetCompare', () => {
  let fixture: ComponentFixture<PlanetCompare>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [providePlanets(PLANETS)] });
    fixture = TestBed.createComponent(PlanetCompare);
    fixture.componentRef.setInput('planets', '');
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const button = (name: string) =>
    [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === name)!;
  const pick = (...names: string[]) => {
    for (const name of names) {
      button(name).click();
      fixture.detectChanges();
    }
  };
  const cells = (selector: string) =>
    [...host.querySelectorAll(selector)].map((cell) => cell.textContent.trim());

  it('asks for a planet while none is picked', () => {
    expect(host.querySelector('table')).toBeNull();
    expect(host.textContent).toContain('Pick a planet');
  });

  it.each([
    [undefined, ['Earth', 'Mars']],
    ['sun,venus', ['Sun', 'Venus']],
    ['pluto,mars,mars', ['Mars']],
    ['sun,earth,mars,venus', ['Sun', 'Earth', 'Mars']],
  ])('starts with the planets of the address (%s)', (planets, names) => {
    fixture.componentRef.setInput('planets', planets);
    fixture.detectChanges();
    expect(cells('thead th').slice(1)).toEqual(names);
  });

  it('keeps the selection in the address', () => {
    const location = TestBed.inject(Location);
    pick('Mars', 'Sun');
    expect(location.path()).toBe('/compare?planets=mars,sun');
    pick('Mars', 'Sun');
    expect(location.path()).toBe('/compare?planets=');
  });

  it('compares the picked planets in the order in which they were picked', () => {
    pick('Mars', 'Earth');
    expect(cells('thead th')).toEqual(['Property', 'Mars', 'Earth']);
    expect(button('Mars').getAttribute('aria-selected')).toBe('true');
  });

  it('has a row for every property that any of the planets has', () => {
    pick('Earth', 'Sun');
    const rows = Object.fromEntries(
      [...host.querySelectorAll('tbody tr')].map((row) => [
        row.querySelector('th')?.textContent.trim(),
        [...row.querySelectorAll('td')].map((cell) => cell.textContent.trim()),
      ]),
    );
    expect(rows).toMatchObject({
      Diameter: ['250 km', '1,000 km'],
      'Orbit period': ['365 days', '—'],
      'Surface temperature': ['—', '5,500 °C'],
    });
  });

  it('draws the planets to scale', () => {
    pick('Earth', 'Mars');
    const widths = () =>
      [...host.querySelectorAll<HTMLElement>('.compare__disc')].map((disc) =>
        disc.style.getPropertyValue('--size'),
      );
    expect(widths()).toEqual(['96', '48']);
    pick('Sun');
    expect(widths()).toEqual(['24', '12', '96']);
  });

  it('allows three planets at most, and dropping one again', () => {
    pick('Sun', 'Earth', 'Mars');
    expect(button('Venus').ariaDisabled).toBe('true');
    pick('Sun');
    expect(button('Venus').ariaDisabled).toBe('false');
    expect(cells('thead th')).toEqual(['Property', 'Earth', 'Mars']);
  });
});
