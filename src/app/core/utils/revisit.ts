import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * For pages that write their state into the address without the router. A link to the page
 * itself changes the address back, but none of the page's inputs, which are still what they
 * were for the router. So the page has to go back to them on its own.
 */
export const onRevisit = (reset: () => void): void => {
  inject(Router)
    .events.pipe(
      filter((event) => event instanceof NavigationEnd),
      takeUntilDestroyed(),
    )
    .subscribe(reset);
};
