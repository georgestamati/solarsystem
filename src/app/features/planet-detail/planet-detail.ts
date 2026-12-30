import {
  afterRenderEffect,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { KeyboardService } from '../../core/services/keyboard.service';
import {
  isStar,
  PlanetDataService,
  type StagePosition,
} from '../../core/services/planet-data.service';
import { SpeechService } from '../../core/services/speech.service';
import { VoiceService } from '../../core/services/voice.service';
import { titleCase } from '../../core/utils/planet-names';
import { moonProfile, planetProfile, type ProfileEntry } from '../../core/utils/profile';
import { cssUrl, moonTexture, planetTexture } from '../../core/utils/textures';
import { FactsCarousel } from '../../shared/components/facts-carousel/facts-carousel';
import {
  type GalleryImage,
  ImageGallery,
} from '../../shared/components/image-gallery/image-gallery';
import { SizeComparison } from '../../shared/components/size-comparison/size-comparison';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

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
  /** Half of the map is dark. */
  isPartial: boolean;
}

@Component({
  selector: 'app-planet-detail',
  imports: [FactsCarousel, ImageGallery, RouterLink, SizeComparison, TexturePipe, TitleCasePipe],
  templateUrl: './planet-detail.html',
  styleUrl: './planet-detail.scss',
  host: { '(document:keydown.escape)': 'closeCard($event)' },
})
export class PlanetDetail {
  private readonly data = inject(PlanetDataService);
  private readonly keyboard = inject(KeyboardService);
  protected readonly speech = inject(SpeechService);

  /** Route param `:planetName`, bound by the router via withComponentInputBinding(). */
  readonly planetName = input.required<string>();

  /** Query param `?moon=`, set by the search. */
  readonly moon = input<string>();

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
    const planet = this.planet();
    if (!planet) {
      return [];
    }
    if (isStar(planet)) {
      return planet.companions.flatMap(({ name, pos }) => {
        const companion = this.data.getPlanet(name);
        return companion
          ? {
              name,
              pos,
              texture: planetTexture(name),
              hdTexture: planetTexture(name, 'hd'),
              profile: planetProfile(companion),
              hasPage: true,
              isPartial: false,
            }
          : [];
      });
    }
    return (planet.moons ?? []).map((moon) => ({
      name: moon.name,
      pos: moon.pos,
      texture: moonTexture(planet.name, moon.name),
      hdTexture: moonTexture(planet.name, moon.name),
      profile: moonProfile(moon),
      hasPage: false,
      isPartial: moon.hasPartialMap ?? false,
    }));
  });

  /** For the rings, which lie in the plane of the equator. */
  protected readonly ringTilt = computed(() => {
    const planet = this.planet();
    return planet && !isStar(planet) && planet.hasRings ? `${planet.axialTiltDeg}deg` : undefined;
  });

  /** The planet's own map, followed by those of its satellites. */
  readonly galleryImages = computed<GalleryImage[]>(() => {
    const planet = this.planet();
    return planet
      ? [
          { src: planetTexture(planet.name, 'hd'), caption: titleCase(planet.name) },
          ...this.satellites().map(({ name, hdTexture, isPartial }) => ({
            src: hdTexture,
            caption: isPartial
              ? `${titleCase(name)}, whose dark part no spacecraft has photographed`
              : titleCase(name),
          })),
        ]
      : [];
  });

  protected readonly cssUrl = cssUrl;

  /**
   * Moons under the pointer or with the focus, the latest last. Starts over on another
   * planet, because an element that disappears under the pointer reports no mouseleave.
   */
  private readonly moonsInUse = linkedSignal<unknown, string[]>({
    source: this.planet,
    computation: () => [],
  });
  /** The moon whose card is open. */
  protected readonly openMoon = computed(() => this.moonsInUse().at(-1));

  private readonly infoPanel = viewChild<ElementRef<HTMLElement>>('infoPanel');

  private readonly moonDiscs = viewChildren<ElementRef<HTMLElement>>('moonDisc');

  constructor() {
    // The focus opens the card. This has to follow each navigation, which moves the focus
    // to the page, and wait for the data.
    const navigation = toSignal(
      inject(Router).events.pipe(filter((event) => event instanceof NavigationEnd)),
    );
    afterRenderEffect({
      mixedReadWrite: () => {
        navigation();
        const index = this.satellites().findIndex(({ name }) => name === this.moon());
        this.moonDiscs()[index]?.nativeElement.focus();
      },
    });

    // The panel element is reused, so new content would keep the old scroll position.
    afterRenderEffect({
      write: () => {
        this.planet();
        this.activeTab();
        const panel = this.infoPanel()?.nativeElement;
        if (panel) {
          panel.scrollTop = 0;
        }
      },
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
        } else {
          this.galleryOpen.set(true);
        }
      });
  }

  protected enterMoon(name: string): void {
    this.moonsInUse.update((moons) => [...moons, name]);
  }

  protected leaveMoon(name: string): void {
    this.moonsInUse.update((moons) => moons.filter((_, i) => i !== moons.lastIndexOf(name)));
  }

  /** Escape closes the card of a moon, wherever the focus is, instead of leaving the page. */
  protected closeCard(event: Event): void {
    // An open dialog closes on Escape too, and is above the card.
    if (this.openMoon() && !this.keyboard.isDialogOpen()) {
      event.preventDefault();
      this.moonsInUse.set([]);
    }
  }

  protected onTabKeydown(event: KeyboardEvent, index: number): void {
    // Alt+Left, for example, is the browser's way back.
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    const target = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: -1 }[event.key];
    const tab = target === undefined ? undefined : this.tabs.at(target % this.tabs.length);
    if (!tab) {
      return;
    }
    // Keeps the arrow keys from also switching to another planet.
    event.preventDefault();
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
