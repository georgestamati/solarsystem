import {
  afterRenderEffect,
  Component,
  computed,
  type ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TitleCasePipe } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AudioService } from '../../../core/services/audio.service';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { MotionService } from '../../../core/services/motion.service';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { ThemeService } from '../../../core/services/theme.service';
import { VoiceService } from '../../../core/services/voice.service';
import { Icon } from '../icon/icon';

/** Navigation and global controls, present on every page. */
@Component({
  selector: 'app-header',
  imports: [Icon, RouterLink, RouterLinkActive, TitleCasePipe],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  protected readonly planets = inject(PlanetDataService).planets;
  protected readonly keyboard = inject(KeyboardService);
  protected readonly theme = inject(ThemeService);
  protected readonly motion = inject(MotionService);
  protected readonly audio = inject(AudioService);
  protected readonly fullscreen = inject(FullscreenService);
  protected readonly voice = inject(VoiceService);

  private readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');
  private readonly navigation = toSignal(inject(Router).events);

  constructor() {
    // On phones the links do not all fit.
    afterRenderEffect(() => {
      this.navigation();
      this.planets();
      this.nav()
        .nativeElement.querySelector('[aria-current=page]')
        ?.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
  }

  protected readonly themeLabel = computed(() =>
    this.theme.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
  );
  protected readonly motionLabel = computed(() =>
    this.motion.isPaused() ? 'Play animations' : 'Pause animations',
  );
  protected readonly soundLabel = computed(() =>
    this.audio.isMuted() ? 'Unmute sounds' : 'Mute sounds',
  );
  protected readonly fullscreenLabel = computed(() =>
    this.fullscreen.isFullscreen() ? 'Exit fullscreen' : 'Enter fullscreen',
  );
}
