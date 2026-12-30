import { computed, Service } from '@angular/core';
import { httpResource } from '@angular/common/http';

/** Where a body is drawn next to the one it orbits, in units of the stage; see its styles. */
export interface StagePosition {
  top: number;
  left: number;
  scale: number;
}

interface Body {
  name: string;
  diameterKm: number;
  rotationHours: number;
}

interface OrbitingBody extends Body {
  /** From the body it orbits. */
  distanceKm: number;
  orbitDays: number;
  inclinationDeg: number;
}

/** A body with a page of its own. */
interface Texts {
  introduction: string[];
  description: string[];
  facts: string[];
}

export interface Moon extends OrbitingBody {
  /** No spacecraft has seen its north, which is dark on the map. */
  hasPartialMap?: boolean;
  pos: StagePosition;
}

export interface Planet extends OrbitingBody, Texts {
  /** All known moons, not only the ones listed in `moons`. */
  moonCount: number;
  /** In m/s², including the effect of rotation. For gas and ice giants at the cloud tops. */
  gravity: number;
  axialTiltDeg: number;
  hasRings?: boolean;
  moons?: Moon[];
}

export interface Star extends Body, Texts {
  coreTemperatureC: number;
  surfaceTemperatureC: number;
  /** The planets that are drawn around it. */
  companions: Array<{ name: string; pos: StagePosition }>;
}

export const isStar = (body: Star | Planet): body is Star => 'companions' in body;

export interface SolarSystem {
  /** Outwards, starting with the Sun. */
  planets: Array<Star | Planet>;
}

const DATA_URL = 'data/solar-system.json';

@Service()
export class PlanetDataService {
  private readonly solarSystem = httpResource<SolarSystem>(() => DATA_URL);

  /** All bodies, or an empty list while loading or after a failed request. */
  readonly planets = computed<Array<Star | Planet>>(() =>
    // value() throws while the resource is in an error state, so guard with hasValue().
    this.solarSystem.hasValue() ? this.solarSystem.value().planets : [],
  );

  readonly isLoading = this.solarSystem.isLoading;
  readonly error = this.solarSystem.error;

  getPlanet(name: string): Star | Planet | undefined {
    return this.planets().find((p) => p.name === name);
  }

  reload(): void {
    this.solarSystem.reload();
  }
}
