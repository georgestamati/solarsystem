import { Component, computed, inject, input } from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { TINY_PX, toScale } from '../../../core/utils/scale';
import { TexturePipe } from '../../pipes/texture-pipe';

const MAX_SIZE_PX = 96;

@Component({
  selector: 'app-size-comparison',
  imports: [DecimalPipe, TexturePipe, TitleCasePipe],
  templateUrl: './size-comparison.html',
  styleUrl: './size-comparison.scss',
})
export class SizeComparison {
  readonly planetName = input.required<string>();
  readonly diameterKm = input.required<number>();

  private readonly data = inject(PlanetDataService);
  private readonly earthKm = computed(() => this.data.getPlanet('earth')?.diameterKm ?? NaN);

  protected readonly TINY_PX = TINY_PX;

  protected readonly bodies = computed(() => {
    const largest = Math.max(this.diameterKm(), this.earthKm());
    return [
      { name: 'earth', size: toScale(this.earthKm(), largest, MAX_SIZE_PX) },
      { name: this.planetName(), size: toScale(this.diameterKm(), largest, MAX_SIZE_PX) },
    ];
  });

  protected readonly ratio = computed(() => {
    const ratio = this.diameterKm() / this.earthKm();
    return ratio >= 1
      ? `${ratio.toFixed(1)}× as wide as Earth`
      : `${Math.round(ratio * 100)}% as wide as Earth`;
  });
}
