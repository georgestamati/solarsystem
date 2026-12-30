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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AudioService } from '../../core/services/audio.service';
import { FullscreenService } from '../../core/services/fullscreen.service';
import { PlanetDataService } from '../../core/services/planet-data.service';
import { ThemeService } from '../../core/services/theme.service';
import { VoiceService } from '../../core/services/voice.service';
import { cssUrl, moonTexture } from '../../core/utils/textures';
import { MenuComponent } from '../../shared/components/menu/menu.component';
import { ParallaxDirective } from '../../shared/directives/parallax.directive';
import { TexturePipe } from '../../shared/pipes/texture.pipe';

export type SpeedMode = 'real' | 'uniform' | 'custom';

/** In "uniform" mode every body takes this long per orbit. */
const UNIFORM_ORBIT_MS = 10_000;

@Component({
  selector: 'app-galaxy',
  imports: [MenuComponent, ParallaxDirective, RouterLink, TexturePipe, TitleCasePipe],
  templateUrl: './galaxy.component.html',
  styleUrl: './galaxy.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalaxyComponent {
  private readonly voice = inject(VoiceService);
  private readonly router = inject(Router);
  protected readonly fullscreen = inject(FullscreenService);
  protected readonly audio = inject(AudioService);
  protected readonly theme = inject(ThemeService);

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

    this.voice.commands$.pipe(takeUntilDestroyed()).subscribe((cmd) => {
      if (cmd.type === 'navigate' && cmd.payload) {
        void this.router.navigateByUrl(`/${cmd.payload}`);
      }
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
