import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PlanetDataService } from '../../../core/services/planet-data.service';

/** Banner shown when the planet data could not be loaded. */
@Component({
  selector: 'app-load-error',
  template: `
    @if (data.error()) {
      <div class="load-error panel" role="alert">
        <p>The planet data could not be loaded.</p>
        <button type="button" class="btn" (click)="data.reload()">Try again</button>
      </div>
    }
  `,
  styleUrl: './load-error.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadErrorComponent {
  protected readonly data = inject(PlanetDataService);
}
