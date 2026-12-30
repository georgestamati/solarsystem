import { computed, Injectable } from '@angular/core';
import { httpResource } from '@angular/common/http';

/** Where a body is drawn next to the one it orbits, in units of the stage; see its styles. */
export interface StagePosition {
  top: number;
  left: number;
  scale: number;
}

interface Body {
  name: string;
  diameterKm?: number;
  rotationHours?: number;
  /** From the body it orbits. */
  distanceKm?: number;
  orbitDays?: number;
  inclinationDeg?: number;
}

export interface Moon extends Body {
  pos: StagePosition;
}

export interface Planet extends Body {
  /** All known moons, not only the ones listed in `moons`. */
  moonCount?: number;
  axialTiltDeg?: number;
  coreTemperatureC?: number;
  surfaceTemperatureC?: number;
  hasRings?: boolean;
  moons?: Moon[];
  /** The planets drawn around the Sun. */
  companions?: Array<{ name: string; pos: StagePosition }>;
  introduction?: string[];
  description?: string[];
  facts?: string[];
}

export interface SolarSystem {
  planets: Planet[];
}

const DATA_URL = 'data/solar-system.json';

@Injectable({ providedIn: 'root' })
export class PlanetDataService {
  private readonly solarSystem = httpResource<SolarSystem>(() => DATA_URL);

  /** All bodies, or an empty list while loading or after a failed request. */
  readonly planets = computed<Planet[]>(() =>
    // value() throws while the resource is in an error state, so guard with hasValue().
    this.solarSystem.hasValue() ? this.solarSystem.value().planets : [],
  );

  readonly isLoading = this.solarSystem.isLoading;
  readonly error = this.solarSystem.error;

  getPlanet(name: string): Planet | undefined {
    return this.planets().find((p) => p.name === name);
  }

  reload(): void {
    this.solarSystem.reload();
  }
}
