import { Component, computed, inject } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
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

  /** On phones the links do not all fit. */
  protected reveal(link: HTMLElement): void {
    link.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}
