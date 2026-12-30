import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { Router } from '@angular/router';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { DialogComponent } from '../dialog/dialog.component';

interface SearchResult {
  label: string;
  /** For a moon, the planet it orbits. */
  sublabel?: string;
  route: string;
}

@Component({
  selector: 'app-search-dialog',
  imports: [DialogComponent, TitleCasePipe],
  templateUrl: './search-dialog.component.html',
  styleUrl: './search-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchDialogComponent {
  private readonly router = inject(Router);
  private readonly planets = inject(PlanetDataService).planets;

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

    // The data lists the planets as "moons" of the Sun; they are already in the list above.
    const moons: SearchResult[] = this.planets()
      .filter(({ name }) => name !== 'sun')
      .flatMap(({ name, moons = [] }) =>
        moons.map((moon) => ({ label: moon.name, sublabel: name, route: `/${name}` })),
      );
    return [...planets, ...moons].filter(({ label }) => label.includes(query));
  });

  /** Back to the first result whenever the results change. */
  protected readonly activeIndex = linkedSignal({ source: this.results, computation: () => 0 });

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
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

  protected select(result: SearchResult): void {
    this.isOpen.set(false);
    void this.router.navigateByUrl(result.route);
  }
}
