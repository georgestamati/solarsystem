import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { aBody } from '../../../testing/planets';
import { PlanetDataService, type SolarSystem } from './planet-data.service';

const SYSTEM: SolarSystem = {
  planets: [aBody({ name: 'earth', diameterKm: 12756 }), aBody({ name: 'mars', diameterKm: 6792 })],
};

describe('PlanetDataService', () => {
  let service: PlanetDataService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PlanetDataService);
    http = TestBed.inject(HttpTestingController);
    TestBed.tick();
  });

  afterEach(() => http.verify());

  const pendingRequest = () => http.expectOne('data/solar-system.json');
  const settle = () => TestBed.inject(ApplicationRef).whenStable();

  it('is loading, with no planets, until the request completes', async () => {
    expect(service.isLoading()).toBe(true);
    expect(service.planets()).toEqual([]);

    pendingRequest().flush(SYSTEM);
    await settle();

    expect(service.isLoading()).toBe(false);
    expect(service.planets()).toEqual(SYSTEM.planets);
    expect(service.error()).toBeUndefined();
  });

  it('finds a planet by name', async () => {
    pendingRequest().flush(SYSTEM);
    await settle();

    expect(service.getPlanet('earth')).toEqual(SYSTEM.planets[0]);
    expect(service.getPlanet('pluto')).toBeUndefined();
  });

  it('exposes the error and keeps planets readable when the request fails', async () => {
    pendingRequest().flush('nope', { status: 500, statusText: 'Server Error' });
    await settle();

    expect(service.error()).toBeDefined();
    expect(service.planets()).toEqual([]);
  });

  it('recovers through reload() after a failure', async () => {
    pendingRequest().flush('nope', { status: 500, statusText: 'Server Error' });
    await settle();

    service.reload();
    TestBed.tick();
    pendingRequest().flush(SYSTEM);
    await settle();

    expect(service.error()).toBeUndefined();
    expect(service.planets()).toHaveLength(2);
  });
});
