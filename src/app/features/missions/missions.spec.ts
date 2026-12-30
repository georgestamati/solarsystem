import { Location } from '@angular/common';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PLANET_NAMES } from '../../core/utils/planet-names';
import { MISSIONS } from './mission-list';
import { Missions } from './missions';

describe('MISSIONS', () => {
  it('has them in the order of launch', () => {
    const years = MISSIONS.map(({ launched }) => launched);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(new Set(MISSIONS.map(({ name }) => name)).size).toBe(MISSIONS.length);
  });

  it.each(MISSIONS)('sends $name to known bodies, after its launch', ({ launched, visits }) => {
    expect(visits.length).toBeGreaterThan(0);
    const years = visits.map(({ year }) => year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years[0]).toBeGreaterThanOrEqual(launched);
    expect(visits.every(({ body }) => PLANET_NAMES.includes(body))).toBe(true);
  });

  it.each(PLANET_NAMES)('has a mission to %s', (name) => {
    expect(MISSIONS.some(({ visits }) => visits.some(({ body }) => body === name))).toBe(true);
  });
});

describe('Missions', () => {
  let fixture: ComponentFixture<Missions>;
  let host: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(Missions);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const names = () => [...host.querySelectorAll('h2')].map(({ textContent }) => textContent);
  const press = (label: string) => {
    [...host.querySelectorAll('button')]
      .find(({ textContent }) => textContent.trim() === label)!
      .click();
    fixture.detectChanges();
  };

  it('shows all missions, or those to one planet, with an address', () => {
    const location = TestBed.inject(Location);
    expect(names()).toHaveLength(MISSIONS.length);
    press('Uranus');
    expect(names()).toEqual(['Voyager 2']);
    expect(host.querySelector('[role=status]')?.textContent.trim()).toBe('1 mission');
    expect(location.path()).toBe('/missions?body=uranus');
    press('All');
    expect(names()).toHaveLength(MISSIONS.length);
    expect(location.path()).toBe('/missions');
  });

  it('keeps one destination selected when that one is pressed again', () => {
    const selected = () =>
      [...host.querySelectorAll('[aria-selected=true]')].map((chip) => chip.textContent.trim());
    press('All');
    expect(selected()).toEqual(['All']);
    press('Uranus');
    press('Uranus');
    expect(selected()).toEqual(['Uranus']);
    expect(names()).toEqual(['Voyager 2']);
  });

  it('takes the planet from the address, if there is such a planet', () => {
    fixture.componentRef.setInput('body', 'earth');
    fixture.detectChanges();
    expect(names()).toEqual(['Apollo 11', 'Chang’e 4']);
    expect(host.querySelector('[aria-selected=true]')?.textContent.trim()).toBe('Moon');
    expect(host.querySelector<HTMLElement>('.missions__disc')?.style.backgroundImage).toContain(
      'moon',
    );
    fixture.componentRef.setInput('body', 'pluto');
    fixture.detectChanges();
    expect(names()).toHaveLength(MISSIONS.length);
  });
});
