import {
  afterRenderEffect,
  Component,
  inject,
  input,
  model,
  type TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageTransitionService } from '../../../core/services/page-transition.service';

/**
 * Modal window whose content stays in the template of its owner. Material traps the focus,
 * closes it on Escape or a click outside, and returns the focus to the opener.
 */
@Component({
  selector: 'app-dialog',
  template: `<ng-template #content><ng-content /></ng-template>`,
})
export class Dialog {
  readonly label = input.required<string>();
  readonly open = model(false);
  readonly wide = input(false);

  private readonly content = viewChild.required<TemplateRef<unknown>>('content');

  constructor() {
    const dialogs = inject(MatDialog);
    const pageTransition = inject(PageTransitionService);
    const viewContainerRef = inject(ViewContainerRef);

    // After render, so that the content exists when Material looks for what to focus.
    afterRenderEffect({
      mixedReadWrite: (onCleanup) => {
        if (!this.open()) {
          return;
        }
        // It would hide the dialog until it ends.
        pageTransition.skip();
        const dialog = untracked(() =>
          dialogs.open(this.content(), {
            viewContainerRef,
            ariaLabel: this.label(),
            backdropClass: 'dialog-backdrop',
            width: this.wide() ? '70rem' : '30rem',
            maxWidth: 'calc(100vw - 2rem)',
            maxHeight: 'calc(100dvh - 2rem)',
            // At once, for those who start to type
            delayFocusTrap: false,
            exitAnimationDuration: 0,
          }),
        );
        dialog.beforeClosed().subscribe(() => this.open.set(false));
        onCleanup(() => dialog.close());
      },
    });
  }
}
