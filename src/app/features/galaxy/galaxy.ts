import {
  afterRenderEffect,
  Component,
  type ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AudioService } from '../../core/services/audio.service';
import { MotionService } from '../../core/services/motion.service';
import {
  isStar,
  type Planet,
  PlanetDataService,
  type Star,
} from '../../core/services/planet-data.service';
import { DAYS_PER_YEAR } from '../../core/utils/profile';
import { cssUrl, moonTexture } from '../../core/utils/textures';
import { Parallax } from '../../shared/directives/parallax';
import { TexturePipe } from '../../shared/pipes/texture-pipe';

export type SpeedMode = 'real' | 'uniform' | 'custom';

/** In "uniform" mode every body takes this long per orbit. */
const UNIFORM_ORBIT_MS = 10_000;

/** The Earth's orbit takes this long, and the others in proportion. */
const SECONDS_PER_YEAR = 10;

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
  /** The orbits stand still then, so there is no speed to control. */
  protected readonly isMotionReduced = inject(MotionService).isReduced;

  readonly planets = inject(PlanetDataService).planets;
  readonly speedMode = signal<SpeedMode>('real');
  readonly customSpeed = signal(1);

  protected readonly moonTexture = cssUrl(moonTexture('earth', 'moon'));

  private readonly galaxyRef = viewChild.required<ElementRef<HTMLElement>>('galaxyRef');

  constructor() {
    afterRenderEffect({
      mixedReadWrite: () => {
        this.planets(); // re-apply once the orbits have been rendered
        this.applySpeed(this.speedMode(), this.customSpeed());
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

  protected hasRings(body: Star | Planet): boolean {
    return !isStar(body) && body.hasRings === true;
  }

  setSpeedMode(mode: SpeedMode): void {
    this.speedMode.set(mode);
  }

  onCustomSpeedChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (value > 0) {
      this.customSpeed.set(value);
      this.speedMode.set('custom');
    }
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
  private applySpeed(mode: SpeedMode, customSpeed: number): void {
    const orbiting = this.galaxyRef().nativeElement.querySelectorAll('.orbit, .planet-wrap');
    for (const element of orbiting) {
      for (const animation of element.getAnimations()) {
        const period = Number(animation.effect?.getTiming().duration);
        const uniformRate = period > 0 ? period / UNIFORM_ORBIT_MS : 1;
        const rates: Record<SpeedMode, number> = {
          real: 1,
          uniform: uniformRate,
          custom: customSpeed,
        };
        animation.updatePlaybackRate(rates[mode]);
      }
    }
  }
}
