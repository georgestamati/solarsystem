import {
  afterRenderEffect,
  Component,
  computed,
  type ElementRef,
  inject,
  viewChildren,
} from '@angular/core';
import { Location } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { TitleCasePipe } from '@angular/common';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { filter, map } from 'rxjs';
import { AudioService } from '../../../core/services/audio.service';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { MotionService } from '../../../core/services/motion.service';
import { ThemeService } from '../../../core/services/theme.service';
import { VoiceService } from '../../../core/services/voice.service';
import { DISCOVER_PAGES } from '../../../core/utils/pages';
import { PLANET_NAMES } from '../../../core/utils/planet-names';
import { urlPath } from '../../../core/utils/url';

/** Navigation and global controls, present on every page. */
@Component({
  selector: 'app-header',
  imports: [MatIcon, MatIconButton, MatTooltip, RouterLink, TitleCasePipe],
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class Header {
  protected readonly pages = ['galaxy', ...PLANET_NAMES, 'discover'];

  protected readonly openPage = toSignal(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(({ urlAfterRedirects }) => urlPath(urlAfterRedirects)),
    ),
    { initialValue: urlPath(inject(Location).path()) },
  );
  /** The link to the open page, or to the one that leads to it. */
  protected readonly openLink = computed(() =>
    DISCOVER_PAGES.some(({ path }) => path === this.openPage()) ? 'discover' : this.openPage(),
  );
  private readonly links = viewChildren<ElementRef<HTMLElement>>('link');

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

  constructor() {
    // On phones the links do not all fit.
    afterRenderEffect({
      write: () => {
        this.links()[this.pages.indexOf(this.openLink())]?.nativeElement.scrollIntoView({
          block: 'nearest',
          inline: 'center',
        });
      },
    });
  }
}
