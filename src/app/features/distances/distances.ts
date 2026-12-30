import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MotionService } from '../../core/services/motion.service';
import { isStar, PlanetDataService } from '../../core/services/planet-data.service';
import { lightHours } from '../../core/utils/light';
import { titleCase } from '../../core/utils/planet-names';
import { formatDuration } from '../../core/utils/profile';

/** Makes the way to Neptune about 50 screens long, and the Earth an eighth of a pixel wide. */
const KM_PER_PX = 100_000;

/** Scrolling is not exact: this close to a body counts as being there. */
const TOLERANCE_KM = 5 * KM_PER_PX;

/** Without a scroll event for this long, the page has come to rest. */
const REST_MS = 200;

interface Stop {
  name: string;
  distanceKm: number;
  light: string;
  /** In pixels, like the size */
  top: number;
  size: number;
}

/** The solar system to scale, from the top to the bottom of a very long page. */
@Component({
  selector: 'app-distances',
  imports: [DecimalPipe, MatButton, MatIcon, RouterLink, TitleCasePipe],
  templateUrl: './distances.html',
  styleUrl: './distances.scss',
})
export class Distances {
  private readonly planets = inject(PlanetDataService).planets;
  private readonly isMotionReduced = inject(MotionService).isReduced;

  protected readonly kmPerPx = KM_PER_PX;
  protected readonly stops = computed(() =>
    this.planets().map((body): Stop => {
      const distanceKm = isStar(body) ? 0 : body.distanceKm;
      return {
        name: body.name,
        distanceKm,
        light: formatDuration(lightHours(distanceKm)),
        top: distanceKm / KM_PER_PX,
        size: body.diameterKm / KM_PER_PX,
      };
    }),
  );
  protected readonly length = computed(() => this.stops().at(-1)?.top ?? 0);

  /** How far from the Sun the middle of the screen is. */
  protected readonly positionKm = signal(0);
  protected readonly light = computed(() => formatDuration(lightHours(this.positionKm())));
  /** Where a jump leads to, while it is on its way. */
  private readonly target = signal<Stop | undefined>(undefined);
  /** The next jump starts there, so that two quick presses lead two bodies further. */
  private readonly startKm = computed(() => this.target()?.distanceKm ?? this.positionKm());
  protected readonly previous = computed(() =>
    this.stops()
      .filter(({ distanceKm }) => distanceKm < this.startKm() - TOLERANCE_KM)
      .at(-1),
  );
  protected readonly next = computed(() =>
    this.stops().find(({ distanceKm }) => distanceKm > this.startKm() + TOLERANCE_KM),
  );
  /** For screen readers, which do not see where a jump has led. */
  protected readonly arrival = signal('');
  private restTimer?: ReturnType<typeof setTimeout>;

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  private readonly markers = viewChildren<ElementRef<HTMLElement>>('marker');

  constructor() {
    const destroyRef = inject(DestroyRef);
    // The page scrolls in <main>, and scroll events do not bubble.
    const measure = (): void => this.measure();
    const onScroll = (): void => {
      this.measure();
      this.waitForRest();
    };
    afterNextRender(() => {
      const options = { capture: true, passive: true };
      document.addEventListener('scroll', onScroll, options);
      window.addEventListener('resize', measure);
      destroyRef.onDestroy(() => {
        document.removeEventListener('scroll', onScroll, options);
        window.removeEventListener('resize', measure);
        clearTimeout(this.restTimer);
      });
      this.measure();
    });
  }

  protected jumpTo(stop: Stop | undefined): void {
    if (!stop) {
      return;
    }
    this.target.set(stop);
    this.arrival.set('');
    this.markers()[this.stops().indexOf(stop)]?.nativeElement.scrollIntoView({
      block: 'center',
      behavior: this.isMotionReduced() ? 'instant' : 'smooth',
    });
    this.waitForRest();
  }

  private waitForRest(): void {
    clearTimeout(this.restTimer);
    this.restTimer = setTimeout(() => {
      const target = this.target();
      if (target && Math.abs(target.distanceKm - this.positionKm()) <= TOLERANCE_KM) {
        this.arrival.set(`${titleCase(target.name)}, sunlight takes ${target.light}`);
      }
      this.target.set(undefined);
    }, REST_MS);
  }

  private measure(): void {
    const track = this.track().nativeElement;
    const page = track.closest('main')?.getBoundingClientRect();
    const middle = page ? page.top + page.height / 2 : window.innerHeight / 2;
    const km = (middle - track.getBoundingClientRect().top) * KM_PER_PX;
    this.positionKm.set(Math.min(Math.max(km, 0), this.length() * KM_PER_PX));
  }
}
