import {
  afterRenderEffect,
  ChangeDetectionStrategy,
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
import { PlanetDataService } from '../../core/services/planet-data.service';
import { cssUrl, moonTexture } from '../../core/utils/textures';
import { ParallaxDirective } from '../../shared/directives/parallax.directive';
import { TexturePipe } from '../../shared/pipes/texture.pipe';

export type SpeedMode = 'real' | 'uniform' | 'custom';

/** In "uniform" mode every body takes this long per orbit. */
const UNIFORM_ORBIT_MS = 10_000;

@Component({
  selector: 'app-galaxy',
  imports: [ParallaxDirective, RouterLink, TexturePipe, TitleCasePipe],
  templateUrl: './galaxy.component.html',
  styleUrl: './galaxy.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalaxyComponent {
  protected readonly audio = inject(AudioService);
  /** The orbits stand still then, so there is no speed to control. */
  protected readonly isMotionReduced = inject(MotionService).isReduced;

  readonly planets = inject(PlanetDataService).planets;
  readonly speedMode = signal<SpeedMode>('real');
  readonly customSpeed = signal(1);

  protected readonly moonTexture = cssUrl(moonTexture('earth', 'moon'));

  private readonly galaxyRef = viewChild.required<ElementRef<HTMLElement>>('galaxyRef');

  constructor() {
    afterRenderEffect(() => {
      this.planets(); // re-apply once the orbits have been rendered
      this.applySpeed(this.speedMode(), this.customSpeed());
    });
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

  /**
   * The stylesheet owns each body's real orbital period; this only changes the playback rate.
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
