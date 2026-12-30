import { afterRenderEffect, Directive, inject, input } from '@angular/core';
import { MatInput } from '@angular/material/input';

/** Whether a Material field shows its error. It would only know by itself in a form of Angular's. */
@Directive({ selector: 'input[matInput][appInvalid]' })
export class Invalid {
  readonly appInvalid = input.required<boolean>();

  constructor() {
    const field = inject(MatInput);
    afterRenderEffect({
      write: () => {
        field.errorState = this.appInvalid();
        field.stateChanges.next();
      },
    });
  }
}
