import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { DialogComponent } from '../dialog/dialog.component';
import { IconComponent } from '../icon/icon.component';

interface Shortcut {
  keys: string[];
  description: string;
}

const SHORTCUTS: Shortcut[] = [
  { keys: ['Ctrl', 'K'], description: 'Search planets and moons' },
  { keys: ['\u2190', '\u2192'], description: 'Previous or next planet' },
  { keys: ['Esc'], description: 'Close a dialog, or go to the galaxy' },
  { keys: ['?'], description: 'Show or hide this help' },
  { keys: ['F'], description: 'Toggle fullscreen' },
];

@Component({
  selector: 'app-keyboard-help',
  imports: [DialogComponent, IconComponent],
  templateUrl: './keyboard-help.component.html',
  styleUrl: './keyboard-help.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KeyboardHelpComponent {
  protected readonly isOpen = inject(KeyboardService).helpOpen;
  protected readonly shortcuts = SHORTCUTS;
}
