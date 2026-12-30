import {
  afterRenderEffect,
  Component,
  computed,
  type ElementRef,
  inject,
  linkedSignal,
  viewChildren,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { Router } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { isStar, PlanetDataService } from '../../../core/services/planet-data.service';
import { Dialog } from '../dialog/dialog';

interface SearchResult {
  label: string;
  /** For a moon, the planet it orbits. */
  sublabel?: string;
  route: string;
  /** The body itself, in the address of its planet. */
  queryParams?: Record<string, string>;
}

@Component({
  selector: 'app-search-dialog',
  imports: [Dialog, MatIcon, TitleCasePipe],
  templateUrl: './search-dialog.html',
  styleUrl: './search-dialog.scss',
})
export class SearchDialog {
  private readonly router = inject(Router);
  private readonly data = inject(PlanetDataService);
  private readonly planets = this.data.planets;
  private readonly options = viewChildren<ElementRef<HTMLElement>>('option');

  protected readonly isOpen = inject(KeyboardService).searchOpen;

  /** Cleared each time the dialog opens or closes. */
  protected readonly query = linkedSignal({ source: this.isOpen, computation: () => '' });

  protected readonly results = computed<SearchResult[]>(() => {
    const query = this.query().toLowerCase().trim();
    const planets: SearchResult[] = this.planets().map(({ name }) => ({
      label: name,
      route: `/${name}`,
    }));
    if (!query) {
      return planets;
    }

    const moons: SearchResult[] = this.planets().flatMap((planet) =>
      (isStar(planet) ? [] : (planet.moons ?? [])).map((moon) => ({
        label: moon.name,
        sublabel: planet.name,
        route: `/${planet.name}`,
        queryParams: { moon: moon.name },
      })),
    );
    const results = [...planets, ...moons].filter(({ label }) => label.includes(query));
    // Names that start with the text come first.
    return [
      ...results.filter(({ label }) => label.startsWith(query)),
      ...results.filter(({ label }) => !label.startsWith(query)),
    ];
  });

  /** Back to the first result whenever the results change. */
  protected readonly activeIndex = linkedSignal({ source: this.results, computation: () => 0 });

  protected readonly emptyText = computed(() => {
    if (this.data.error()) {
      return 'The planet data could not be loaded';
    }
    return this.data.isLoading() ? 'Loading…' : 'No results found';
  });

  constructor() {
    // The focus stays in the text field, so the browser does not scroll by itself.
    afterRenderEffect({
      mixedReadWrite: () => {
        this.options()[this.activeIndex()]?.nativeElement.scrollIntoView({ block: 'nearest' });
      },
    });
  }

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected onPointerMove({ movementX, movementY }: MouseEvent, index: number): void {
    // The list also scrolls below a pointer that rests; the keyboard is in charge then.
    if (movementX || movementY) {
      this.activeIndex.set(index);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const { length } = this.results();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const offset = event.key === 'ArrowDown' ? 1 : -1;
      if (length > 0) {
        this.activeIndex.update((index) => (index + offset + length) % length);
      }
    } else if (event.key === 'Enter') {
      const result = this.results()[this.activeIndex()];
      if (result) {
        this.select(result);
      }
    }
  }

  protected select({ route, queryParams = {} }: SearchResult): void {
    this.isOpen.set(false);
    void this.router.navigate([route], {
      queryParams,
      // Points at the same moon again
      onSameUrlNavigation: 'reload',
    });
  }
}
