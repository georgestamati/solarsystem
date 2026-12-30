import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { KeyboardService } from './core/services/keyboard.service';
import { ThemeService } from './core/services/theme.service';
import { VoiceService } from './core/services/voice.service';
import { HeaderComponent } from './shared/components/header/header.component';
import { KeyboardHelpComponent } from './shared/components/keyboard-help/keyboard-help.component';
import { LoadErrorComponent } from './shared/components/load-error/load-error.component';
import { SearchDialogComponent } from './shared/components/search-dialog/search-dialog.component';

@Component({
  selector: 'app-root',
  imports: [
    HeaderComponent,
    KeyboardHelpComponent,
    LoadErrorComponent,
    RouterOutlet,
    SearchDialogComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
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
          // Otherwise the dialog would go on covering the new page.
          keyboard.searchOpen.set(false);
          keyboard.helpOpen.set(false);
          void router.navigateByUrl(command.type === 'home' ? '/galaxy' : `/${command.planet}`);
        }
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
