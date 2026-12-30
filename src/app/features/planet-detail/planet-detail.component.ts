import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { PlanetDataService, type PlanetDescription } from '../../core/services/planet-data.service';
import { VoiceService } from '../../core/services/voice.service';
import { cssUrl, moonTexture, planetTexture } from '../../core/utils/textures';
import { FactsCarouselComponent } from '../../shared/components/facts-carousel/facts-carousel.component';
import {
  type GalleryImage,
  ImageGalleryComponent,
} from '../../shared/components/image-gallery/image-gallery.component';
import { SizeComparisonComponent } from '../../shared/components/size-comparison/size-comparison.component';
import { TexturePipe } from '../../shared/pipes/texture.pipe';

export type InfoTab = 'profile' | 'intro' | 'description';

const TABS: Array<{ id: InfoTab; label: string }> = [
  { id: 'profile', label: 'Profile' },
  { id: 'intro', label: 'Introduction' },
  { id: 'description', label: 'Description' },
];

const titleCase = (name: string): string => name.charAt(0).toUpperCase() + name.slice(1);

@Component({
  selector: 'app-planet-detail',
  imports: [
    FactsCarouselComponent,
    ImageGalleryComponent,
    RouterLink,
    SizeComparisonComponent,
    TexturePipe,
    TitleCasePipe,
  ],
  templateUrl: './planet-detail.component.html',
  styleUrl: './planet-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanetDetailComponent {
  private readonly router = inject(Router);
  private readonly data = inject(PlanetDataService);
  private readonly voice = inject(VoiceService);

  /** Route param `:planetName`, bound by the router via withComponentInputBinding(). */
  readonly planetName = input('');

  /** Undefined while the data is loading, and for an unknown name. */
  readonly planet = computed(() => this.data.getPlanet(this.planetName()));

  readonly tabs = TABS;

  /** Both go back to their initial state when another planet is opened. */
  readonly activeTab = linkedSignal<unknown, InfoTab>({
    source: this.planet,
    computation: () => 'profile',
  });
  readonly galleryOpen = linkedSignal({ source: this.planet, computation: () => false });

  /** The text of the active tab; the profile tab shows a table instead. */
  readonly activeText = computed(() => {
    const contents = this.planet()?.contents;
    switch (this.activeTab()) {
      case 'intro':
        return contents?.introduction;
      case 'description':
        return contents?.description;
      case 'profile':
        return undefined;
    }
  });

  /** The planet's own map, followed by those of its moons. */
  readonly galleryImages = computed<GalleryImage[]>(() => {
    const planet = this.planet();
    if (!planet) {
      return [];
    }
    return [
      { src: planetTexture(planet.name, 'hd'), caption: titleCase(planet.name) },
      ...(planet.moons ?? []).map(({ name }) => ({
        src: planet.name === 'sun' ? planetTexture(name, 'hd') : moonTexture(planet.name, name),
        caption: titleCase(name),
      })),
    ];
  });

  private readonly infoPanel = viewChild<ElementRef<HTMLElement>>('infoPanel');

  constructor() {
    // The panel element is reused, so new content would keep the old scroll position.
    afterRenderEffect(() => {
      this.planet();
      this.activeTab();
      const panel = this.infoPanel()?.nativeElement;
      if (panel) {
        panel.scrollTop = 0;
      }
    });

    // Once the data is there, an unknown name leads back to the galaxy.
    effect(() => {
      if (this.data.planets().length > 0 && !this.planet()) {
        void this.router.navigateByUrl('/galaxy');
      }
    });

    this.voice.start();
    inject(DestroyRef).onDestroy(() => {
      this.voice.stop();
      speechSynthesis.cancel();
    });

    this.voice.commands$.pipe(takeUntilDestroyed()).subscribe((cmd) => {
      if (cmd.type === 'sidebar' && cmd.payload) {
        this.activeTab.set(cmd.payload as InfoTab);
      }
      if (cmd.type === 'gallery') {
        this.galleryOpen.set(true);
      }
      if (cmd.type === 'home') {
        void this.router.navigateByUrl('/galaxy');
      }
      if (cmd.type === 'navigate' && cmd.payload) {
        void this.router.navigateByUrl(`/${cmd.payload}`);
      }
    });
  }

  protected entries(description: PlanetDescription | undefined): Array<[string, string]> {
    return Object.entries(description ?? {});
  }

  /** The Sun's "moons" are the planets themselves, which have their own maps. */
  protected moonImageUrl(planetName: string, moonName: string): string {
    return cssUrl(
      planetName === 'sun' ? planetTexture(moonName) : moonTexture(planetName, moonName),
    );
  }

  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const tab = offset && this.tabs.at((index + offset) % this.tabs.length);
    if (!tab) {
      return;
    }
    // Keep the arrow keys from also switching to another planet.
    event.stopPropagation();
    this.activeTab.set(tab.id);
    (event.currentTarget as HTMLElement).parentElement
      ?.querySelector<HTMLElement>(`#tab-${tab.id}`)
      ?.focus();
  }

  protected readActiveText(): void {
    const content = this.activeText()?.content.join(' ');
    if (content) {
      speechSynthesis.speak(new SpeechSynthesisUtterance(content));
    }
  }
}
