import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Planet } from '../../core/services/planet-data.service';
import { providePlanets } from '../../core/services/testing';
import { PlanetCompareComponent } from './planet-compare.component';

const PLANETS: Planet[] = [
  { name: 'sun', diameterKm: 1000, description: { diameter: '1 000 km', heat: '5 500 °C' } },
  { name: 'earth', diameterKm: 250, description: { diameter: '250 km', orbit: '365 days' } },
  { name: 'mars', diameterKm: 125, description: { diameter: '125 km' } },
  { name: 'venus' },
];

describe('PlanetCompareComponent', () => {
  let fixture: ComponentFixture<PlanetCompareComponent>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [providePlanets(PLANETS)] });
    fixture = TestBed.createComponent(PlanetCompareComponent);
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

  it('shows no comparison until a planet is picked', () => {
    expect(host.querySelector('table')).toBeNull();
  });

  it('compares the picked planets in the order in which they were picked', () => {
    pick('Mars', 'Earth');
    expect(cells('thead th')).toEqual(['Property', 'Mars', 'Earth']);
    expect(button('Mars').getAttribute('aria-pressed')).toBe('true');
  });

  it('has a row for every property that any of the planets has', () => {
    pick('Earth', 'Sun');
    expect(cells('tbody th')).toEqual(['diameter', 'orbit', 'heat']);
    expect(cells('tbody tr:last-child td')).toEqual(['—', '5 500 °C']);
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
    expect(button('Venus').disabled).toBe(true);
    pick('Sun');
    expect(button('Venus').disabled).toBe(false);
    expect(cells('thead th')).toEqual(['Property', 'Earth', 'Mars']);
  });

  it('copes with a planet without data', () => {
    pick('Venus');
    expect(cells('thead th')).toEqual(['Property', 'Venus']);
  });
});
