import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ImageGalleryComponent } from './image-gallery.component';

describe('ImageGalleryComponent', () => {
  let fixture: ComponentFixture<ImageGalleryComponent>;
  let host: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(ImageGalleryComponent);
    fixture.componentRef.setInput('label', 'Mars image gallery');
    fixture.componentRef.setInput('images', [
      { src: 'mars.jpg', caption: 'Mars' },
      { src: 'phobos.jpg', caption: 'Phobos' },
      { src: 'deimos.jpg', caption: 'Deimos' },
    ]);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const shown = () => {
    fixture.detectChanges();
    return host.querySelector('img')?.alt;
  };
  const click = (label: string) => {
    host.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
  };
  const press = (key: string) =>
    host.querySelector('img')!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

  it('starts with the first image', () => {
    expect(shown()).toBe('Mars');
    expect(host.querySelector('figcaption')?.textContent).toContain('1 of 3');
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

  it('closes, and starts over when it is opened again', () => {
    click('Next image');
    click('Close gallery');
    expect(shown()).toBeUndefined();
    fixture.componentInstance.open.set(true);
    expect(shown()).toBe('Mars');
  });
});
