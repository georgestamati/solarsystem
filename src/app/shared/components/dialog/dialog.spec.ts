import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { PageTransitionService } from '../../../core/services/page-transition.service';
import { Dialog } from './dialog';

@Component({
  imports: [Dialog],
  template: `<app-dialog label="Demo" [(open)]="open"><p>Content</p></app-dialog>`,
})
class HostComponent {
  readonly open = signal(false);
}

describe('Dialog', () => {
  let fixture: ComponentFixture<HostComponent>;
  let dialog: HTMLDialogElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  });

  const open = (value: boolean) => {
    fixture.componentInstance.open.set(value);
    fixture.detectChanges();
  };

  it('is closed at first and has a name', () => {
    expect(dialog.open).toBe(false);
    expect(dialog.getAttribute('aria-label')).toBe('Demo');
  });

  it('follows the open state', () => {
    const showModal = vi.spyOn(dialog, 'showModal');
    open(true);
    expect(showModal).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(true);

    open(false);
    expect(dialog.open).toBe(false);
  });

  it('ends the animation between two pages, which would cover it', () => {
    const skip = vi.spyOn(TestBed.inject(PageTransitionService), 'skip');
    open(true);
    expect(skip).toHaveBeenCalledTimes(1);
  });

  it('reports when the browser closes it, for example on Escape', () => {
    open(true);
    dialog.close();
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('closes on a click on the backdrop, but not on the content', () => {
    open(true);
    const press = (element: Element) =>
      element.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    const content = dialog.querySelector('p')!;

    press(content);
    content.click();
    expect(fixture.componentInstance.open()).toBe(true);

    // Dragging from the content to the backdrop ends in a click on the dialog.
    press(content);
    dialog.click();
    expect(fixture.componentInstance.open()).toBe(true);

    press(dialog);
    dialog.click();
    expect(fixture.componentInstance.open()).toBe(false);
  });
});
