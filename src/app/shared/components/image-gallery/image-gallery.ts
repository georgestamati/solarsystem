import { Component, computed, input, linkedSignal, model } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Dialog } from '../dialog/dialog';

export interface GalleryImage {
  src: string;
  caption: string;
}

@Component({
  selector: 'app-image-gallery',
  imports: [Dialog, MatIcon, MatIconButton],
  templateUrl: './image-gallery.html',
  styleUrl: './image-gallery.scss',
})
export class ImageGallery {
  readonly label = input.required<string>();
  readonly images = input.required<GalleryImage[]>();
  readonly open = model(false);

  /** Starts over whenever the images change or the gallery is reopened. */
  protected readonly index = linkedSignal({
    source: () => ({ images: this.images(), open: this.open() }),
    computation: () => 0,
  });
  protected readonly current = computed(() => this.images()[this.index()]);

  /** Starts over with each image. */
  protected readonly state = linkedSignal<unknown, 'loading' | 'loaded' | 'failed'>({
    source: () => ({ image: this.current(), open: this.open() }),
    computation: () => 'loading',
  });

  protected onKey({ key }: KeyboardEvent): void {
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      this.step(key === 'ArrowLeft' ? -1 : 1);
    }
  }

  protected step(offset: 1 | -1): void {
    const count = this.images().length;
    this.index.update((index) => (index + offset + count) % count);
  }
}
