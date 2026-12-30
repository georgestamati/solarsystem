import {
  afterNextRender,
  Component,
  type ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  NavigationSkipped,
  NavigationStart,
  Router,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';
import { KeyboardService } from './core/services/keyboard.service';
import { ThemeService } from './core/services/theme.service';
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

    // Otherwise an open dialog would go on covering the page. The router skips a navigation
    // to the page that is already open.
    router.events
      .pipe(
        filter((event) => event instanceof NavigationStart || event instanceof NavigationSkipped),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        keyboard.searchOpen.set(false);
        keyboard.helpOpen.set(false);
      });

    // All pages scroll in <main>, so the scroll position is not up to the browser or the router:
    // new pages start at the top, and Back and Forward return to where the user was.
    const injector = inject(Injector);
    const positions = new Map<number, number>();
    let pageId = 0;
    let restored: number | undefined;
    router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        positions.set(pageId, this.main().nativeElement.scrollTop);
        restored = event.restoredState?.navigationId;
      }
    });
    router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(({ id }) => {
        const main = this.main().nativeElement;
        const top = restored === undefined ? 0 : (positions.get(restored) ?? 0);
        pageId = id;
        main.scrollTop = 0;
        if (top) {
          // Once the page is as long as it was
          afterNextRender(() => (main.scrollTop = top), { injector });
        }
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
