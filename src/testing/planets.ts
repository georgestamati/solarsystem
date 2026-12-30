import { signal } from '@angular/core';
import { PlanetDataService, type Planet } from '../app/core/services/planet-data.service';

/** Provides PlanetDataService with fixed data. */
export const providePlanets = (planets: Planet[]) => {
  const list = signal(planets);
  return {
    provide: PlanetDataService,
    useValue: {
      planets: list,
      isLoading: signal(false),
      error: signal<Error | undefined>(undefined),
      getPlanet: (name: string) => list().find((planet) => planet.name === name),
    },
  };
};
