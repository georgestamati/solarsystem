import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageGallery } from './image-gallery';

describe('ImageGallery', () => {
  let fixture: ComponentFixture<ImageGallery>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ImageGallery);
    fixture.componentRef.setInput('label', 'Mars image gallery');
    fixture.componentRef.setInput('images', [
      { src: 'mars.jpg', caption: 'Mars' },
      { src: 'phobos.jpg', caption: 'Phobos' },
      { src: 'deimos.jpg', caption: 'Deimos' },
    ]);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
  });

  const dialog = () => document.querySelector<HTMLElement>('mat-dialog-container');
  const shown = () => {
    fixture.detectChanges();
    return dialog()?.querySelector('img')?.alt;
  };
  const click = (label: string) => {
    dialog()!.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
  };
  const press = (key: string) =>
    dialog()!
      .querySelector('img')!
      .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  it('starts with the first image', () => {
    expect(shown()).toBe('Mars');
    expect(dialog()!.querySelector('figcaption')?.textContent).toContain('1 of 3');
  });

  it('steps through the images with the buttons, wrapping around', () => {
    click('Next image');
    expect(shown()).toBe('Phobos');
    click('Previous image');
    click('Previous image');
    expect(shown()).toBe('Deimos');
  });

  it('steps through the images with the arrow keys', () => {
    press('ArrowLeft');
    expect(shown()).toBe('Deimos');
    press('ArrowRight');
    expect(shown()).toBe('Mars');
  });

  it('says that an image is loading, and when it could not be loaded', () => {
    const status = () => {
      fixture.detectChanges();
      return dialog()!.querySelector('[role=status]')!.textContent.trim();
    };
    const image = () => dialog()!.querySelector('img')!;
    expect(status()).toBe('Loading…');
    image().dispatchEvent(new Event('load'));
    expect(status()).toBe('');

    const first = image();
    click('Next image');
    expect(status()).toBe('Loading…');
    expect(image()).not.toBe(first);
    image().dispatchEvent(new Event('error'));
    expect(status()).toContain('could not be loaded');
  });

  it('closes, and starts over when it is opened again', async () => {
    click('Next image');
    click('Close gallery');
    fixture.detectChanges();
    await vi.waitFor(() => expect(dialog()).toBeNull());
    fixture.componentInstance.open.set(true);
    expect(shown()).toBe('Mars');
  });
});
