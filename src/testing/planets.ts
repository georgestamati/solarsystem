import { signal } from '@angular/core';
import {
  type Moon,
  type Planet,
  PlanetDataService,
  type Star,
} from '../app/core/services/planet-data.service';

type Named<T> = Partial<T> & { name: string };
/** The figures that a test does not mention do not matter to it. */
export type BodyFixture = Omit<Named<Planet> & Named<Star>, 'moons'> & {
  moons?: Array<Named<Moon>>;
};

const FIGURES = { diameterKm: 1000, rotationHours: 10, distanceKm: 5000, orbitDays: 50 };

export const aMoon = (moon: Named<Moon>): Moon => ({
  ...FIGURES,
  inclinationDeg: 1,
  pos: { top: 0, left: 0, scale: 1 },
  ...moon,
});

/** A planet, or a star if it has companions. */
export const aBody = ({ companions, moons, ...body }: BodyFixture): Star | Planet => ({
  ...FIGURES,
  inclinationDeg: 1,
  moonCount: 0,
  gravity: 5,
  axialTiltDeg: 20,
  coreTemperatureC: 2000,
  surfaceTemperatureC: 1000,
  introduction: [],
  description: [],
  facts: [],
  ...body,
  ...(moons && { moons: moons.map(aMoon) }),
  ...(companions && { companions }),
});

/** Provides PlanetDataService with fixed data. */
export const providePlanets = (planets: BodyFixture[]) => {
  const list = signal(planets.map(aBody));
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
