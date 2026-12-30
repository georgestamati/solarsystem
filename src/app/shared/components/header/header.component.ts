import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AudioService } from '../../../core/services/audio.service';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { PlanetDataService } from '../../../core/services/planet-data.service';
import { ThemeService } from '../../../core/services/theme.service';
import { VoiceService } from '../../../core/services/voice.service';
import { IconComponent } from '../icon/icon.component';

/** Navigation and global controls, present on every page. */
@Component({
  selector: 'app-header',
  imports: [IconComponent, RouterLink, RouterLinkActive, TitleCasePipe],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  protected readonly planets = inject(PlanetDataService).planets;
  protected readonly keyboard = inject(KeyboardService);
  protected readonly theme = inject(ThemeService);
  protected readonly audio = inject(AudioService);
  protected readonly fullscreen = inject(FullscreenService);
  protected readonly voice = inject(VoiceService);

  protected readonly themeLabel = computed(() =>
    this.theme.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
  );
  protected readonly soundLabel = computed(() =>
    this.audio.isMuted() ? 'Unmute sounds' : 'Mute sounds',
  );
  protected readonly fullscreenLabel = computed(() =>
    this.fullscreen.isFullscreen() ? 'Exit fullscreen' : 'Enter fullscreen',
  );
}
