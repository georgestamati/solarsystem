import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  MatChipListbox,
  MatChipOption,
  type MatChipSelectionChange,
} from '@angular/material/chips';
import { isStar, PlanetDataService } from '../../core/services/planet-data.service';
import { SPEED_OF_LIGHT } from '../../core/utils/light';
import { formatDuration } from '../../core/utils/profile';
import { cssUrl, moonTexture, planetTexture } from '../../core/utils/textures';

const CAR = { name: 'Car', speed: 100 };

/** Speeds in km per hour */
const VEHICLES = [
  { name: 'On foot', speed: 5 },
  CAR,
  { name: 'Airliner', speed: 900 },
  { name: 'Voyager 1', speed: 61_000 },
  { name: 'Parker Solar Probe', speed: 690_000 },
  { name: 'Light', speed: SPEED_OF_LIGHT * 3600 },
];

/** How long it takes from the Earth to the other bodies. */
@Component({
  selector: 'app-travel',
  imports: [DecimalPipe, MatChipListbox, MatChipOption, RouterLink, TitleCasePipe],
  templateUrl: './travel.html',
  styleUrl: './travel.scss',
})
export class Travel {
  private readonly planets = inject(PlanetDataService).planets;

  protected readonly vehicles = VEHICLES;
  protected readonly vehicle = signal(CAR);

  /** The nearest first */
  private readonly destinations = computed(() => {
    const earth = this.planets().find(({ name }) => name === 'earth');
    if (!earth || isStar(earth)) {
      return [];
    }
    const others = this.planets()
      .filter((body) => body !== earth)
      .map((body) => ({
        name: body.name,
        page: body.name,
        texture: cssUrl(planetTexture(body.name)),
        // The planets are closest when they are on the same side of the Sun.
        distanceKm: Math.abs(earth.distanceKm - (isStar(body) ? 0 : body.distanceKm)),
      }));
    const moons = (earth.moons ?? []).map(({ name, distanceKm }) => ({
      name,
      page: earth.name,
      texture: cssUrl(moonTexture(earth.name, name)),
      distanceKm,
    }));
    return [...moons, ...others].sort((a, b) => a.distanceKm - b.distanceKm);
  });

  protected onChipChange(
    { isUserInput, selected, source }: MatChipSelectionChange,
    vehicle: typeof CAR,
  ): void {
    if (isUserInput) {
      if (selected) {
        this.vehicle.set(vehicle);
      } else {
        source.select(); // One of them always is
      }
    }
  }

  protected readonly trips = computed(() =>
    this.destinations().map((destination) => ({
      ...destination,
      duration: formatDuration(destination.distanceKm / this.vehicle().speed),
    })),
  );
}
