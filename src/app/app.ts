import { Component, type ElementRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { KeyboardService } from './core/services/keyboard.service';
import { ThemeService } from './core/services/theme.service';
import { VoiceService } from './core/services/voice.service';
import { Header } from './shared/components/header/header';
import { KeyboardHelp } from './shared/components/keyboard-help/keyboard-help';
import { AppStatus } from './shared/components/app-status/app-status';
import { SearchDialog } from './shared/components/search-dialog/search-dialog';

@Component({
  selector: 'app-root',
  imports: [AppStatus, Header, KeyboardHelp, RouterOutlet, SearchDialog],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  constructor() {
    // Applies the saved theme from the first render on.
    inject(ThemeService);

    const router = inject(Router);
    const keyboard = inject(KeyboardService);

    inject(VoiceService)
      .commands$.pipe(takeUntilDestroyed())
      .subscribe((command) => {
        if (command.type === 'home' || command.type === 'navigate') {
          void router.navigateByUrl(command.type === 'home' ? '/galaxy' : `/${command.planet}`);
        }
      });

    // Otherwise an open dialog would go on covering the new page.
    router.events
      .pipe(
        filter((event) => event instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        keyboard.searchOpen.set(false);
        keyboard.helpOpen.set(false);
      });

    // All pages scroll in <main>, which the router does not reset.
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(({ id }) => {
        const main = this.main().nativeElement;
        main.scrollTop = 0;
        // Lets keyboard and screen reader users start with the new page, not after the first load.
        if (id > 1) {
          main.focus();
        }
      });
  }

  protected skipToMain(event: Event): void {
    // The plain link would resolve against <base href> and leave the page.
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
