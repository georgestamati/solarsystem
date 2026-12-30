import { computed, Injectable } from '@angular/core';
import { httpResource } from '@angular/common/http';

export type PlanetDescription = Record<string, string>;

export interface PlanetPosition {
  top: string;
  left: string;
  scale: string;
}

export interface Moon {
  name: string;
  description: PlanetDescription;
  pos: PlanetPosition;
}

export interface PlanetContent {
  profile: { title: string };
  introduction: { title: string; content: string[] };
  description: { title: string; content: string[] };
}

export interface Planet {
  name: string;
  description?: PlanetDescription;
  moons?: Moon[];
  pos?: PlanetPosition;
  rings?: string;
  contents?: PlanetContent;
  facts?: string[];
  diameterKm?: number;
}

export interface SolarSystem {
  title: string;
  records: Planet[];
}

const DATA_URL = 'data/planets.json';

@Injectable({ providedIn: 'root' })
export class PlanetDataService {
  private readonly solarSystem = httpResource<SolarSystem>(() => DATA_URL);

  /** All bodies, or an empty list while loading or after a failed request. */
  readonly planets = computed<Planet[]>(() =>
    // value() throws while the resource is in an error state, so guard with hasValue().
    this.solarSystem.hasValue() ? this.solarSystem.value().records : [],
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
