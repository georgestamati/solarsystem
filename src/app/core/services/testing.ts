import { signal } from '@angular/core';
import { PlanetDataService, type Planet } from './planet-data.service';

/** Provides PlanetDataService with fixed data. */
export const providePlanets = (planets: Planet[]) => {
  const list = signal(planets);
  return {
    provide: PlanetDataService,
    useValue: {
      planets: list,
      getPlanet: (name: string) => list().find((planet) => planet.name === name),
    },
  };
};
