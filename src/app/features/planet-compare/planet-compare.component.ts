import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { type Planet, PlanetDataService } from '../../core/services/planet-data.service';
import { planetProfile } from '../../core/utils/profile';
import { toScale } from '../../core/utils/scale';
import { TexturePipe } from '../../shared/pipes/texture.pipe';

const MAX_SIZE_PX = 96;

@Component({
  selector: 'app-planet-compare',
  imports: [TexturePipe, TitleCasePipe],
  templateUrl: './planet-compare.component.html',
  styleUrl: './planet-compare.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanetCompareComponent {
  protected readonly allPlanets = inject(PlanetDataService).planets;
  protected readonly maxSelected = 3;

  /** Names, in the order in which they were picked. */
  protected readonly selected = signal<string[]>([]);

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
    Math.max(...this.selectedPlanets().map((p) => p.diameterKm ?? 0)),
  );

  protected toggle(name: string): void {
    this.selected.update((names) =>
      names.includes(name)
        ? names.filter((n) => n !== name)
        : [...names, name].slice(0, this.maxSelected),
    );
  }

  protected isSelected(name: string): boolean {
    return this.selected().includes(name);
  }

  protected relativeSize(planet: Planet): number {
    return toScale(planet.diameterKm ?? 0, this.largestKm(), MAX_SIZE_PX);
  }
}
