import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PlanetDataService, type StagePosition } from '../../core/services/planet-data.service';
import { SpeechService } from '../../core/services/speech.service';
import { VoiceService } from '../../core/services/voice.service';
import { titleCase } from '../../core/utils/planet-names';
import { moonProfile, planetProfile, type ProfileEntry } from '../../core/utils/profile';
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

interface Satellite {
  name: string;
  pos: StagePosition;
  texture: string;
  hdTexture: string;
  profile: ProfileEntry[];
  /** Planets around the Sun lead to their own page. */
  hasPage: boolean;
}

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
  private readonly data = inject(PlanetDataService);
  protected readonly speech = inject(SpeechService);

  /** Route param `:planetName`, bound by the router via withComponentInputBinding(). */
  readonly planetName = input.required<string>();

  /** Undefined until the data has been loaded. */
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
    const planet = this.planet();
    switch (this.activeTab()) {
      case 'intro':
        return planet?.introduction;
      case 'description':
        return planet?.description;
      case 'profile':
        return undefined;
    }
  });

  protected readonly profile = computed(() => {
    const planet = this.planet();
    return planet ? planetProfile(planet) : [];
  });

  /** What is drawn around the planet: its moons, or the planets in the case of the Sun. */
  protected readonly satellites = computed<Satellite[]>(() => {
    const { name: planetName, moons = [], companions = [] } = this.planet() ?? { name: '' };
    return [
      ...moons.map((moon) => ({
        name: moon.name,
        pos: moon.pos,
        texture: moonTexture(planetName, moon.name),
        hdTexture: moonTexture(planetName, moon.name),
        profile: moonProfile(moon),
        hasPage: false,
      })),
      ...companions.map(({ name, pos }) => ({
        name,
        pos,
        texture: planetTexture(name),
        hdTexture: planetTexture(name, 'hd'),
        profile: planetProfile(this.data.getPlanet(name) ?? { name }),
        hasPage: true,
      })),
    ];
  });

  /** The planet's own map, followed by those of its satellites. */
  readonly galleryImages = computed<GalleryImage[]>(() => {
    const planet = this.planet();
    return planet
      ? [
          { src: planetTexture(planet.name, 'hd'), caption: titleCase(planet.name) },
          ...this.satellites().map(({ name, hdTexture }) => ({
            src: hdTexture,
            caption: titleCase(name),
          })),
        ]
      : [];
  });

  protected readonly cssUrl = cssUrl;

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

    // Reading stops when its text goes away.
    effect((onCleanup) => {
      if (this.activeText()) {
        onCleanup(() => this.speech.stop());
      }
    });

    inject(VoiceService)
      .commands$.pipe(takeUntilDestroyed())
      .subscribe((command) => {
        if (command.type === 'tab') {
          this.activeTab.set(command.tab);
        } else if (command.type === 'gallery') {
          this.galleryOpen.set(true);
        }
      });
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

  protected toggleReading(content: string[]): void {
    if (this.speech.isSpeaking()) {
      this.speech.stop();
    } else {
      this.speech.speak(content.join(' '));
    }
  }
}
