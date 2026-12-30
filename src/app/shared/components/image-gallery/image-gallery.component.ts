import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  model,
} from '@angular/core';
import { DialogComponent } from '../dialog/dialog.component';
import { IconComponent } from '../icon/icon.component';

export interface GalleryImage {
  src: string;
  caption: string;
}

@Component({
  selector: 'app-image-gallery',
  imports: [DialogComponent, IconComponent],
  templateUrl: './image-gallery.component.html',
  styleUrl: './image-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageGalleryComponent {
  readonly label = input.required<string>();
  readonly images = input.required<GalleryImage[]>();
  readonly open = model(false);

  /** Starts over whenever the images change or the gallery is reopened. */
  protected readonly index = linkedSignal({
    source: () => ({ images: this.images(), open: this.open() }),
    computation: () => 0,
  });
  protected readonly current = computed(() => this.images()[this.index()]);

  protected step(offset: 1 | -1): void {
    const count = this.images().length;
    this.index.update((index) => (index + offset + count) % count);
  }
}
