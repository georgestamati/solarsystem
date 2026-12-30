import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { PageTransitionService } from '../../../core/services/page-transition.service';
import { Dialog } from './dialog';

@Component({
  imports: [Dialog],
  template: `<app-dialog label="Demo" [(open)]="open">Content</app-dialog>`,
})
class HostComponent {
  readonly open = signal(false);
}

describe('Dialog', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  const openDialogs = () => TestBed.inject(MatDialog).openDialogs;
  const container = () => document.querySelector('mat-dialog-container');
  const open = async (value: boolean) => {
    fixture.componentInstance.open.set(value);
    await fixture.whenStable();
  };

  it('is closed at first', () => {
    expect(container()).toBeNull();
  });

  it('follows the open state', async () => {
    await open(true);
    expect(openDialogs()).toHaveLength(1);
    expect(container()?.getAttribute('aria-label')).toBe('Demo');

    await open(false);
    await vi.waitFor(() => expect(container()).toBeNull());
  });

  it('has the focus at once', async () => {
    await open(true);
    expect(container()?.contains(document.activeElement)).toBe(true);
  });

  it('ends the animation between two pages, which would cover it', async () => {
    const skip = vi.spyOn(TestBed.inject(PageTransitionService), 'skip');
    await open(true);
    expect(skip).toHaveBeenCalledTimes(1);
  });

  it('closes on a click beside it, and can be opened again', async () => {
    await open(true);
    document.querySelector<HTMLElement>('.cdk-overlay-backdrop')!.click();
    expect(fixture.componentInstance.open()).toBe(false);
    await fixture.whenStable();
    await vi.waitFor(() => expect(container()).toBeNull());
    await open(true);
    expect(container()).not.toBeNull();
  });

  it('closes with the back button of a phone', async () => {
    let watcher: EventTarget | undefined;
    const destroy = vi.fn();
    vi.stubGlobal(
      'CloseWatcher',
      class extends EventTarget {
        readonly destroy = destroy;
        constructor() {
          super();
          // eslint-disable-next-line @typescript-eslint/no-this-alias
          watcher = this;
        }
      },
    );
    await open(true);
    watcher?.dispatchEvent(new Event('close'));
    expect(fixture.componentInstance.open()).toBe(false);
    await fixture.whenStable();
    expect(destroy).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('goes away together with its owner', async () => {
    await open(true);
    fixture.destroy();
    await vi.waitFor(() => expect(container()).toBeNull());
  });
});
