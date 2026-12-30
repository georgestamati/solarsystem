import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TitleCasePipe, KeyValuePipe } from '@angular/common';
import { PlanetDataService, type Planet, type Moon } from '../../core/services/planet-data.service';
import { VoiceService } from '../../core/services/voice.service';
import { cssUrl, moonTexture, planetTexture } from '../../core/utils/textures';
import { MenuComponent } from '../../shared/components/menu/menu.component';
import { FactsCarouselComponent } from '../../shared/components/facts-carousel/facts-carousel.component';
import { SizeComparisonComponent } from '../../shared/components/size-comparison/size-comparison.component';
import { TexturePipe } from '../../shared/pipes/texture.pipe';

type SidebarTab = 'profile' | 'intro' | 'description' | null;

@Component({
  selector: 'app-planet-detail',
  standalone: true,
  imports: [
    MenuComponent,
    TitleCasePipe,
    KeyValuePipe,
    FactsCarouselComponent,
    SizeComparisonComponent,
    TexturePipe,
  ],
  templateUrl: './planet-detail.component.html',
  styleUrl: './planet-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanetDetailComponent {
  private readonly router = inject(Router);
  private readonly data = inject(PlanetDataService);
  private readonly voice = inject(VoiceService);

  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');

  /** Route param `:planetName`, bound by the router via withComponentInputBinding(). */
  readonly planetName = input('');

  /** All planets from the resource -- used for prev/next navigation in menu. */
  readonly allPlanets = this.data.planets;

  /**
   * The resolved Planet object -- pure derivation, no side-effects.
   * Returns null while the resource is still loading.
   */
  readonly planet = computed<Planet | null>(() => {
    const name = this.planetName();
    if (!name) {
      return null;
    }
    return this.data.getPlanet(name) ?? null;
  });

  /**
   * Active sidebar tab -- automatically resets to null whenever the planet
   * changes, using linkedSignal's source+computation pattern.
   */
  readonly activeTab = linkedSignal<Planet | null, SidebarTab>({
    source: this.planet,
    computation: () => null,
  });

  readonly hoveredMoon = signal<Moon | null>(null);
  readonly galleryImages = signal<string[]>([]);
  readonly modalOpen = signal(false);
  readonly modalIndex = signal(0);

  readonly tabs: SidebarTab[] = ['profile', 'intro', 'description'];

  readonly descriptionEntries = computed(() => {
    const desc = this.planet()?.description;
    if (!desc) {
      return [];
    }
    return Object.entries(desc).map(([key, value]) => ({ key, value }));
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    /**
     * Redirect to /galaxy if the route param names a planet that doesn't exist
     * once data has loaded. effect() is correct for router side-effects.
     */
    effect(() => {
      const name = this.planetName();
      const loaded = this.data.planets().length > 0;
      const missing = name && loaded && !this.data.getPlanet(name);
      if (missing) {
        void this.router.navigateByUrl('/galaxy');
      }
    });

    // Start voice recognition; stop + cancel speech on destroy
    this.voice.start();
    destroyRef.onDestroy(() => {
      this.voice.stop();
      speechSynthesis.cancel();
    });

    // Voice command handling -- auto-cleaned up via takeUntilDestroyed
    this.voice.commands$.pipe(takeUntilDestroyed()).subscribe((cmd) => {
      if (cmd.type === 'sidebar' && cmd.payload) {
        this.toggleTab(cmd.payload as SidebarTab);
      }
      if (cmd.type === 'gallery') {
        this.openGallery();
      }
      if (cmd.type === 'home') {
        void this.router.navigateByUrl('/galaxy');
      }
      if (cmd.type === 'navigate' && cmd.payload) {
        void this.router.navigateByUrl(`/${cmd.payload}`);
      }
    });
  }

  toggleTab(tab: SidebarTab): void {
    this.activeTab.update((current) => (current === tab ? null : tab));
  }

  hoverMoon(moon: Moon | null): void {
    this.hoveredMoon.set(moon);
  }

  /** The Sun's "moons" are the planets themselves, which have their own maps. */
  moonImageUrl(planetName: string, moonName: string): string {
    return cssUrl(
      planetName === 'sun' ? planetTexture(moonName) : moonTexture(planetName, moonName),
    );
  }

  openGallery(): void {
    const p = this.planet();
    if (!p) {
      return;
    }
    this.galleryImages.set([planetTexture(p.name, 'hd')]);
    this.modalOpen.set(true);
    setTimeout(() => this.closeButton()?.nativeElement.focus(), 50);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  prevSlide(): void {
    const len = this.galleryImages().length;
    this.modalIndex.update((i) => (i - 1 + len) % len);
  }

  nextSlide(): void {
    const len = this.galleryImages().length;
    this.modalIndex.update((i) => (i + 1) % len);
  }

  onModalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeModal();
    }
    if (event.key === 'ArrowLeft') {
      this.prevSlide();
    }
    if (event.key === 'ArrowRight') {
      this.nextSlide();
    }
  }

  readActiveText(): void {
    const tab = this.activeTab();
    const p = this.planet();
    if (!p || !tab) {
      return;
    }
    const content =
      tab === 'intro'
        ? p.contents?.introduction.content.join(' ')
        : tab === 'description'
          ? p.contents?.description.content.join(' ')
          : '';
    if (content) {
      const utt = new SpeechSynthesisUtterance(content);
      speechSynthesis.speak(utt);
    }
  }

  navigatePlanet(name: string): void {
    void this.router.navigateByUrl(`/${name}`);
  }
}
