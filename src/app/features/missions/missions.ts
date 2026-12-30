import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Location, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCard } from '@angular/material/card';
import {
  MatChipListbox,
  MatChipOption,
  type MatChipSelectionChange,
} from '@angular/material/chips';
import { PLANET_NAMES } from '../../core/utils/planet-names';
import { cssUrl, moonTexture, planetTexture } from '../../core/utils/textures';
import { MISSIONS } from './mission-list';

@Component({
  selector: 'app-missions',
  imports: [MatCard, MatChipListbox, MatChipOption, RouterLink, TitleCasePipe],
  templateUrl: './missions.html',
  styleUrl: './missions.scss',
})
export class Missions {
  private readonly location = inject(Location);
  private readonly thisYear = new Date().getFullYear();

  /** Query param: the only planet of interest, or the Sun. */
  readonly body = input<string>();

  protected readonly bodies = PLANET_NAMES;
  private readonly requested = computed(() => this.bodies.find((name) => name === this.body()));
  protected readonly selected = linkedSignal(() => this.requested());

  protected readonly missions = computed(() => {
    const selected = this.selected();
    return MISSIONS.filter(
      ({ visits }) => !selected || visits.some(({ body }) => body === selected),
    );
  });

  protected onChipChange(
    { isUserInput, selected, source }: MatChipSelectionChange,
    body: string | undefined,
  ): void {
    if (isUserInput) {
      if (selected) {
        this.select(body);
      } else {
        source.select(); // One of them always is
      }
    }
  }

  private select(body: string | undefined): void {
    this.selected.set(body);
    // Not by the router, for which this would be a new page: it would scroll up and move the focus.
    this.location.replaceState('/missions', body ? `body=${body}` : '', this.location.getState());
  }

  protected pictureOf(body: string): string {
    return cssUrl(body === 'earth' ? moonTexture('earth', 'moon') : planetTexture(body));
  }

  /** Missions to the Earth went to its moon. */
  protected nameOf(body: string): string {
    return body === 'earth' ? 'moon' : body;
  }

  protected isAhead(year: number): boolean {
    return year > this.thisYear;
  }
}
