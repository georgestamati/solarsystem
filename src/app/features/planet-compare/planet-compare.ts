import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Location, TitleCasePipe } from '@angular/common';
import { type Planet, type Star, PlanetDataService } from '../../core/services/planet-data.service';
import { planetProfile } from '../../core/utils/profile';
import { onRevisit } from '../../core/utils/revisit';
import { TINY_PX, toScale } from '../../core/utils/scale';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

/** What a visitor sees who has not picked anything yet. */
const EXAMPLE = 'earth,mars';

@Component({
  selector: 'app-planet-compare',
  imports: [TexturePipe, TitleCasePipe],
  templateUrl: './planet-compare.html',
  styleUrl: './planet-compare.scss',
})
export class PlanetCompare {
  private readonly location = inject(Location);

  /** Query param: names with commas in between, so that a comparison has an address. */
  readonly planets = input<string>();

  protected readonly allPlanets = inject(PlanetDataService).planets;
  protected readonly maxSelected = 3;
  protected readonly TINY_PX = TINY_PX;

  private readonly requested = computed(() => {
    const names = new Set((this.planets() ?? EXAMPLE).split(','));
    return [...names]
      .filter((name) => this.allPlanets().some((planet) => planet.name === name))
      .slice(0, this.maxSelected);
  });

  /** Names, in the order in which they were picked. */
  protected readonly selected = linkedSignal(() => this.requested());

  protected readonly selectedPlanets = computed(() =>
    this.selected().flatMap((name) => this.allPlanets().find((p) => p.name === name) ?? []),
  );

  /** A row for every property that at least one of the selected planets has. */
  protected readonly rows = computed(() => {
    const profiles = this.selectedPlanets().map(planetProfile);
    const labels = new Set(profiles.flat().map(({ label }) => label));
    return [...labels].map((label) => ({
      label,
      values: profiles.map((profile) => profile.find((entry) => entry.label === label)?.value),
    }));
  });

  private readonly largestKm = computed(() =>
    Math.max(...this.selectedPlanets().map((p) => p.diameterKm)),
  );

  constructor() {
    onRevisit(() => this.selected.set(this.requested()));
  }

  protected toggle(name: string): void {
    this.selected.update((names) =>
      names.includes(name)
        ? names.filter((n) => n !== name)
        : [...names, name].slice(0, this.maxSelected),
    );
    // Not by the router, for which this would be a new page: it would scroll up and move the focus.
    this.location.replaceState(
      '/compare',
      `planets=${this.selected().join(',')}`,
      this.location.getState(),
    );
  }

  protected isSelected(name: string): boolean {
    return this.selected().includes(name);
  }

  protected relativeSize(planet: Star | Planet): number {
    return toScale(planet.diameterKm, this.largestKm());
  }
}
