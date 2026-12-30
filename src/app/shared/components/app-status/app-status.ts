import { Component, DOCUMENT, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationError, NavigationSkipped, NavigationStart, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { MatButton } from '@angular/material/button';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { VoiceService } from '../../../core/services/voice.service';

/**
 * Says when the planet data is still on its way, when it or a page could not be loaded, when
 * voice commands have failed, and when there is a new version of the app.
 */
@Component({
  selector: 'app-status',
  imports: [MatButton],
  template: `
    @if (failedUrl(); as url) {
      <div class="status status--error panel" role="alert">
        <p>This page could not be loaded.</p>
        <div class="status__actions">
          <button type="button" matButton="outlined" (click)="open(url)">Try again</button>
          <button type="button" matButton (click)="close()">Close</button>
        </div>
      </div>
    } @else if (data.error()) {
      <div class="status status--error panel" role="alert">
        <p>The planet data could not be loaded.</p>
        <button type="button" matButton="outlined" (click)="reloadData()">Try again</button>
      </div>
    }
    @if (update(); as message) {
      <div class="status status--update panel" role="alert">
        <p>{{ message }}</p>
        <div class="status__actions">
          <button type="button" matButton="outlined" (click)="reload()">Reload</button>
          <button type="button" matButton (click)="update.set(undefined); focusPage()">
            Later
          </button>
        </div>
      </div>
    } @else if (voice.failure(); as message) {
      <div class="status status--update panel" role="alert">
        <p>{{ message }}</p>
        <div class="status__actions">
          <button type="button" matButton (click)="voice.failure.set(undefined); focusPage()">
            Close
          </button>
        </div>
      </div>
    }
    <!-- Always there, because screen readers only announce changes. -->
    <div role="status">
      @if (data.isLoading()) {
        <p class="status status--loading panel">Loading the planets…</p>
      }
    </div>
  `,
  styleUrl: './app-status.scss',
  host: { '(document:visibilitychange)': 'lookForUpdate()' },
})
export class AppStatus {
  protected readonly data = inject(PlanetDataService);
  protected readonly voice = inject(VoiceService);
  private readonly updates = inject(SwUpdate);
  private readonly location = inject(Location);
  private readonly doc = inject(DOCUMENT);

  /** Where the last navigation was going, if it failed. */
  protected readonly failedUrl = signal<string | undefined>(undefined);

  /** Why the app should be loaded again. */
  protected readonly update = signal<string | undefined>(undefined);

  constructor() {
    this.updates.versionUpdates.pipe(takeUntilDestroyed()).subscribe(({ type }) => {
      if (type === 'VERSION_READY') {
        this.update.set('A new version is available.');
      }
    });
    // The files of this version are gone, from the cache and from the server.
    this.updates.unrecoverable.pipe(takeUntilDestroyed()).subscribe(() => {
      this.update.set('This version is out of date and may stop working.');
    });

    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationError) {
          this.failedUrl.set(event.url);
        } else if (event instanceof NavigationStart || event instanceof NavigationSkipped) {
          this.failedUrl.set(undefined);
        }
      });
  }

  /** Otherwise the service worker only looks when the app is loaded, which may be days ago. */
  protected lookForUpdate(): void {
    if (this.updates.isEnabled && this.doc.visibilityState === 'visible') {
      this.updates.checkForUpdate().catch(() => {
        // No network; the next time will do.
      });
    }
  }

  /**
   * Loads the whole app again: the code of a page goes missing when a new version is
   * published, and browsers may remember that a module failed.
   */
  protected open(url: string): void {
    this.location.go(url);
    this.reload();
  }

  protected reload(): void {
    this.doc.location.reload();
  }

  protected close(): void {
    this.failedUrl.set(undefined);
    this.focusPage();
  }

  protected reloadData(): void {
    this.data.reload();
    this.focusPage();
  }

  /** The focused button disappears, and the focus would be lost with it. */
  protected focusPage(): void {
    this.doc.getElementById('main')?.focus();
  }
}
