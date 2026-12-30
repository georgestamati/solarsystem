import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import planetsData from '../assets/data/solar-system.json';
import { routes } from './app.routes';
import { MotionService } from './core/services/motion.service';
import { providePlanets } from './core/services/testing';
import { PLANET_NAMES } from './core/utils/planet-names';

describe('routes', () => {
  const open = async (url: string) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        providePlanets([{ name: 'mars' }]),
        { provide: MotionService, useValue: { isReduced: signal(true) } },
      ],
    });
    const harness = await RouterTestingHarness.create(url);
    return harness.routeNativeElement!.querySelector('h1')?.textContent;
  };

  it.each([
    ['/', 'Solar System', 'Solar System'],
    ['/galaxy', 'The solar system', 'Galaxy – Solar System'],
    ['/compare', 'Compare planets', 'Compare planets – Solar System'],
    ['/mars', 'Mars', 'Mars – Solar System'],
    ['/pluto', 'Lost in space', 'Page not found – Solar System'],
    ['/mars/phobos', 'Lost in space', 'Page not found – Solar System'],
  ])('%s shows "%s" under the title "%s"', async (url, heading, title) => {
    expect(await open(url)).toBe(heading);
    expect(document.title).toBe(title);
  });

  it('knows exactly the planets that have data', () => {
    expect(planetsData.planets.map(({ name }) => name)).toEqual(PLANET_NAMES);
  });
});
