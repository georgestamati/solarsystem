import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  input,
  model,
  viewChild,
} from '@angular/core';

/**
 * Modal window on top of the native `<dialog>`, which traps focus, closes on Escape
 * and returns focus to the opener. A click on the backdrop closes it too.
 */
@Component({
  selector: 'app-dialog',
  template: `
    <!-- Keyboard users close the dialog with Escape, which the browser handles. -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <dialog
      #dialog
      class="dialog"
      [class.dialog--wide]="wide()"
      [attr.aria-label]="label()"
      (pointerdown)="pressedBackdrop = isBackdrop($event)"
      (click)="onClick($event)"
      (close)="open.set(false)"
    >
      <div class="dialog__body"><ng-content /></div>
    </dialog>
  `,
  styleUrl: './dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogComponent {
  readonly label = input.required<string>();
  readonly open = model(false);
  readonly wide = input(false);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // After render, so that the content exists when the browser looks for what to focus.
    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        dialog.showModal();
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
  }

  /** A click also counts as one on the dialog when text is dragged out of it. */
  protected pressedBackdrop = false;

  protected onClick(event: MouseEvent): void {
    if (this.pressedBackdrop && this.isBackdrop(event)) {
      this.open.set(false);
    }
  }

  /** The body covers the whole dialog, so only the backdrop targets the element itself. */
  protected isBackdrop(event: Event): boolean {
    return event.target === this.dialog().nativeElement;
  }
}
