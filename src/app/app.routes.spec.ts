import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { MotionService } from './core/services/motion.service';
import { providePlanets } from '../testing/planets';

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
    ['/discover', 'Discover', 'Discover – Solar System'],
    ['/events', 'Events', 'Events – Solar System'],
    ['/missions', 'Space missions', 'Space missions – Solar System'],
    ['/distances', 'Distances', 'Distances – Solar System'],
    ['/travel', 'Travel time', 'Travel time – Solar System'],
    ['/you', 'You in space', 'You in space – Solar System'],
    ['/quiz', 'Quiz', 'Quiz – Solar System'],
    ['/mars', 'Mars', 'Mars – Solar System'],
    ['/pluto', 'Lost in space', 'Page not found – Solar System'],
    ['/mars/phobos', 'Lost in space', 'Page not found – Solar System'],
  ])('%s shows "%s" under the title "%s"', async (url, heading, title) => {
    expect(await open(url)).toBe(heading);
    expect(document.title).toBe(title);
  });
});
