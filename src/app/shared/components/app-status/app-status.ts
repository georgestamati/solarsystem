import { Component, DOCUMENT, inject } from '@angular/core';
import { Location } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { PlanetDataService } from '../../../core/services/planet-data.service';

/** Says when the planet data is still on its way, and when it or a page could not be loaded. */
@Component({
  selector: 'app-status',
  template: `
    @if (failedUrl(); as url) {
      <div class="status status--error panel" role="alert">
        <p>This page could not be loaded.</p>
        <button type="button" class="btn" (click)="open(url)">Try again</button>
      </div>
    } @else if (data.error()) {
      <div class="status status--error panel" role="alert">
        <p>The planet data could not be loaded.</p>
        <button type="button" class="btn" (click)="data.reload()">Try again</button>
      </div>
    } @else if (data.isLoading()) {
      <p class="status status--loading panel" role="status">Loading the planets…</p>
    }
  `,
  styleUrl: './app-status.scss',
})
export class AppStatus {
  protected readonly data = inject(PlanetDataService);
  private readonly location = inject(Location);
  private readonly doc = inject(DOCUMENT);

  /** Where the last navigation was going, if it failed. */
  protected readonly failedUrl = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd || event instanceof NavigationError),
      map((event) => (event instanceof NavigationError ? event.url : undefined)),
    ),
  );

  /**
   * Loads the whole app again: the code of a page goes missing when a new version is
   * published, and browsers may remember that a module failed.
   */
  protected open(url: string): void {
    this.doc.location.assign(this.location.prepareExternalUrl(url));
  }
}
