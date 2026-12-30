import {
  afterRenderEffect,
  Component,
  inject,
  input,
  model,
  output,
  type TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageTransitionService } from '../../../core/services/page-transition.service';

/** Not in every browser, and not yet among the types of TypeScript. */
declare const CloseWatcher: (new () => EventTarget & { destroy(): void }) | undefined;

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
  /** Keys that are pressed anywhere while the dialog is open. */
  readonly keyPressed = output<KeyboardEvent>();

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
            maxHeight: 'calc(100dvh - 4rem)',
            // At once, for those who start to type
            delayFocusTrap: false,
            exitAnimationDuration: 0,
          }),
        );
        const closed = dialog.beforeClosed().subscribe(() => this.open.set(false));
        dialog.keydownEvents().subscribe((event) => this.keyPressed.emit(event));
        // The back button of a phone closes the dialog too, instead of leaving the page.
        const watcher = typeof CloseWatcher === 'undefined' ? undefined : new CloseWatcher();
        watcher?.addEventListener('close', () => dialog.close());
        onCleanup(() => {
          closed.unsubscribe();
          watcher?.destroy();
          dialog.close();
        });
      },
    });
  }
}
