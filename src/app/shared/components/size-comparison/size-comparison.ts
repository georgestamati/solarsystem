import { Component, computed, input } from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { EARTH_DIAMETER_KM, TINY_PX, toScale } from '../../../core/utils/scale';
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

  protected readonly TINY_PX = TINY_PX;

  protected readonly bodies = computed(() => {
    const largest = Math.max(this.diameterKm(), EARTH_DIAMETER_KM);
    return [
      { name: 'earth', size: toScale(EARTH_DIAMETER_KM, largest, MAX_SIZE_PX) },
      { name: this.planetName(), size: toScale(this.diameterKm(), largest, MAX_SIZE_PX) },
    ];
  });

  protected readonly ratio = computed(() => {
    const ratio = this.diameterKm() / EARTH_DIAMETER_KM;
    return ratio >= 1
      ? `${ratio.toFixed(1)}× as wide as Earth`
      : `${Math.round(ratio * 100)}% as wide as Earth`;
  });
}
