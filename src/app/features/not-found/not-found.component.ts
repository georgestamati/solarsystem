import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <h1 class="title">Lost in space</h1>
    <p>There is no page at this address.</p>
    <a class="btn" routerLink="/galaxy">Go to the galaxy</a>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--space-4);
      place-content: center;
      justify-items: center;
      height: 100%;
      padding: var(--space-4);
      text-align: center;
    }

    .title {
      font-size: var(--text-xl);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {}
