import { type EnvironmentProviders, inject, provideEnvironmentInitializer } from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import arrowDownward from './arrow_downward.svg' with {
  loader: 'text',
};
import arrowUpward from './arrow_upward.svg' with {
  loader: 'text',
};
import check from './check.svg' with { loader: 'text' };
import chevronLeft from './chevron_left.svg' with {
  loader: 'text',
};
import chevronRight from './chevron_right.svg' with {
  loader: 'text',
};
import close from './close.svg' with { loader: 'text' };
import darkMode from './dark_mode.svg' with { loader: 'text' };
import fullscreen from './fullscreen.svg' with { loader: 'text' };
import fullscreenExit from './fullscreen_exit.svg' with {
  loader: 'text',
};
import help from './help.svg' with { loader: 'text' };
import lightMode from './light_mode.svg' with { loader: 'text' };
import mic from './mic.svg' with { loader: 'text' };
import pause from './pause.svg' with { loader: 'text' };
import photoLibrary from './photo_library.svg' with {
  loader: 'text',
};
import playArrow from './play_arrow.svg' with { loader: 'text' };
import rocketLaunch from './rocket_launch.svg' with {
  loader: 'text',
};
import search from './search.svg' with { loader: 'text' };
import stop from './stop.svg' with { loader: 'text' };
import today from './today.svg' with { loader: 'text' };
import volumeOff from './volume_off.svg' with { loader: 'text' };
import volumeUp from './volume_up.svg' with { loader: 'text' };

/** Material Symbols (rounded, weight 400) by the names they have at fonts.google.com/icons. */
const ICONS: Record<string, string> = {
  arrow_downward: arrowDownward,
  arrow_upward: arrowUpward,
  check,
  chevron_left: chevronLeft,
  chevron_right: chevronRight,
  close,
  dark_mode: darkMode,
  fullscreen,
  fullscreen_exit: fullscreenExit,
  help,
  light_mode: lightMode,
  mic,
  pause,
  photo_library: photoLibrary,
  play_arrow: playArrow,
  rocket_launch: rocketLaunch,
  search,
  stop,
  today,
  volume_off: volumeOff,
  volume_up: volumeUp,
};

/** Makes the icons available to `<mat-icon svgIcon="…">`, as a part of the app: also offline. */
export const provideIcons = (): EnvironmentProviders =>
  provideEnvironmentInitializer(() => {
    const registry = inject(MatIconRegistry);
    const sanitizer = inject(DomSanitizer);
    for (const [name, markup] of Object.entries(ICONS)) {
      registry.addSvgIconLiteral(name, sanitizer.bypassSecurityTrustHtml(markup));
    }
  });
