import {
  afterRenderEffect,
  Component,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { Location, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AudioService } from '../../core/services/audio.service';
import { MotionService } from '../../core/services/motion.service';
import {
  isStar,
  type Planet,
  PlanetDataService,
  type Star,
} from '../../core/services/planet-data.service';
import { parseDateValue, toDateValue } from '../../core/utils/dates';
import { heliocentricLongitude } from '../../core/utils/orbits';
import { DAYS_PER_YEAR } from '../../core/utils/profile';
import { cssUrl, moonTexture } from '../../core/utils/textures';
import { Parallax } from '../../shared/directives/parallax';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

export type SpeedMode = 'real' | 'uniform' | 'custom';

const SPEED_MODES: Array<{ id: SpeedMode; label?: string; title: string }> = [
  { id: 'real', label: 'Real', title: 'Real orbital proportions' },
  { id: 'uniform', label: 'Uniform', title: 'All planets orbit at the same speed' },
  { id: 'custom', title: 'Custom speed multiplier' },
];

/** In "uniform" mode every body takes this long per orbit. */
const UNIFORM_ORBIT_MS = 10_000;

/** The Earth's orbit takes this long, and the others in proportion. */
const SECONDS_PER_YEAR = 10;

/** The formula for the positions is made for these years. */
const MIN_DATE = '1800-01-01';
const MAX_DATE = '2050-12-31';

/** Half the size that is recommended for touch targets. */
const TOUCH_RADIUS_PX = 22;

@Component({
  selector: 'app-galaxy',
  imports: [Parallax, RouterLink, TexturePipe, TitleCasePipe],
  templateUrl: './galaxy.html',
  styleUrl: './galaxy.scss',
})
export class Galaxy {
  protected readonly audio = inject(AudioService);
  private readonly location = inject(Location);
  /** The orbits stand still then, so there is no speed to control. */
  protected readonly isMotionReduced = inject(MotionService).isReduced;

  readonly planets = inject(PlanetDataService).planets;
  readonly speedMode = signal<SpeedMode>('real');
  readonly customSpeed = signal(1);

  protected readonly speedModes = SPEED_MODES;
  protected readonly minDate = MIN_DATE;
  protected readonly maxDate = MAX_DATE;

  /** Query param `?date=1969-07-20`, so that a sky has an address. */
  readonly date = input<string>();

  /** The day whose sky is shown. Undefined once the planets move on. */
  protected readonly shownDate = linkedSignal(() =>
    parseDateValue(this.date(), MIN_DATE, MAX_DATE) ? this.date() : undefined,
  );

  /** Where the orbits start: today, or on the day picked last. */
  private readonly start = linkedSignal(
    () => parseDateValue(this.date(), MIN_DATE, MAX_DATE) ?? new Date(),
  );

  protected readonly moonTexture = cssUrl(moonTexture('earth', 'moon'));

  private readonly galaxyRef = viewChild.required<ElementRef<HTMLElement>>('galaxyRef');

  constructor() {
    afterRenderEffect({
      mixedReadWrite: () => {
        this.planets(); // re-apply once the orbits have been rendered
        this.applySpeed(this.shownDate() ? 'still' : this.speedMode(), this.customSpeed());
      },
    });
    afterRenderEffect({
      mixedReadWrite: () => {
        this.start();
        // From the starting point, however far the planets have come
        for (const animation of this.orbitAnimations()) {
          animation.currentTime = 0;
        }
      },
    });
  }

  /** Upside down, the axis of a planet looks the same, but its shadow would change sides. */
  protected axis(body: Star | Planet): string {
    if (isStar(body)) {
      return '0deg';
    }
    const tilt = body.axialTiltDeg;
    return `${tilt > 90 ? tilt - 180 : tilt}deg`;
  }

  protected period(body: Star | Planet): string {
    return isStar(body) ? '0s' : `${(body.orbitDays / DAYS_PER_YEAR) * SECONDS_PER_YEAR}s`;
  }

  /** The part of its orbit that a planet has behind it at the start. */
  protected phase(body: Star | Planet): number {
    return heliocentricLongitude(body.name, this.start()) / 360;
  }

  protected hasRings(body: Star | Planet): boolean {
    return !isStar(body) && body.hasRings === true;
  }

  protected isActive(mode: SpeedMode): boolean {
    return !this.shownDate() && this.speedMode() === mode;
  }

  setSpeedMode(mode: SpeedMode): void {
    this.speedMode.set(mode);
    this.moveOn();
  }

  onCustomSpeedChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (value > 0) {
      this.customSpeed.set(value);
      this.speedMode.set('custom');
      this.moveOn();
    }
  }

  protected onDateChange(event: Event): void {
    const { value } = event.target as HTMLInputElement;
    if (value) {
      this.showDate(value);
    } else {
      this.moveOn();
    }
  }

  protected showToday(): void {
    this.showDate(toDateValue(new Date()));
  }

  /** Puts the planets where they are on that day, and holds them there. */
  private showDate(value: string): void {
    const date = parseDateValue(value, MIN_DATE, MAX_DATE);
    if (date) {
      this.start.set(date);
      this.shownDate.set(value);
      this.updateAddress(`date=${value}`);
    }
  }

  private moveOn(): void {
    if (this.shownDate()) {
      this.shownDate.set(undefined);
      this.updateAddress('');
    }
  }

  /** Not by the router, for which this would be a new page. */
  private updateAddress(query: string): void {
    this.location.replaceState('/galaxy', query, this.location.getState());
  }

  /** On phones most planets are too small to hit with a finger, so a near miss counts. */
  protected openNearest(event: MouseEvent): void {
    const { target, clientX, clientY } = event;
    if ((event as PointerEvent).pointerType === 'mouse' || (target as Element).closest('a')) {
      return;
    }
    const links = [...this.galaxyRef().nativeElement.querySelectorAll<HTMLElement>('a.planet')];
    const [nearest] = links
      .map((link) => {
        // The link itself is tilted along with the planet's axis, but keeps its centre.
        const { x, y, width, height } = link.getBoundingClientRect();
        return { link, distance: Math.hypot(x + width / 2 - clientX, y + height / 2 - clientY) };
      })
      .sort((a, b) => a.distance - b.distance);
    if (nearest && nearest.distance <= TOUCH_RADIUS_PX) {
      nearest.link.click();
    }
  }

  /**
   * The animations run at each body's real orbital period; this only changes the playback rate.
   * Unlike changing `animation-duration`, that keeps every planet where it currently is.
   */
  private applySpeed(mode: SpeedMode | 'still', customSpeed: number): void {
    for (const animation of this.orbitAnimations()) {
      const period = Number(animation.effect?.getTiming().duration);
      const uniformRate = period > 0 ? period / UNIFORM_ORBIT_MS : 1;
      const rates: Record<typeof mode, number> = {
        still: 0,
        real: 1,
        uniform: uniformRate,
        custom: customSpeed,
      };
      animation.updatePlaybackRate(rates[mode]);
    }
  }

  private orbitAnimations(): Animation[] {
    const orbiting = this.galaxyRef().nativeElement.querySelectorAll('.orbit, .planet-wrap');
    return [...orbiting].flatMap((element) => element.getAnimations());
  }
}
