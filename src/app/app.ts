import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/services/theme.service';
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
  constructor() {
    // Applies the saved theme from the first render on.
    inject(ThemeService);
  }
}
