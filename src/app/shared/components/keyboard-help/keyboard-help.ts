import { Component, computed, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatIcon } from '@angular/material/icon';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { VoiceService } from '../../../core/services/voice.service';
import { Dialog } from '../dialog/dialog';

interface Shortcut {
  keys: string[];
  description: string;
}

const SHORTCUTS: Shortcut[] = [
  { keys: ['Ctrl', 'K'], description: 'Search planets and moons' },
  { keys: ['\u2190', '\u2192'], description: 'Previous or next planet' },
  { keys: ['Esc'], description: 'Close a dialog, or go to the galaxy' },
];

@Component({
  selector: 'app-keyboard-help',
  imports: [Dialog, MatCheckbox, MatIcon, MatIconButton],
  templateUrl: './keyboard-help.html',
  styleUrl: './keyboard-help.scss',
})
export class KeyboardHelp {
  protected readonly keyboard = inject(KeyboardService);
  protected readonly voiceIsSupported = inject(VoiceService).isSupported;
  protected readonly isOpen = this.keyboard.helpOpen;
  protected readonly shortcuts = computed(() => [
    ...SHORTCUTS,
    ...(this.keyboard.singleKeysEnabled() ? this.singleKeyShortcuts : []),
  ]);
  private readonly singleKeyShortcuts: Shortcut[] = [
    { keys: ['?'], description: 'Show or hide this help' },
    ...(inject(FullscreenService).isSupported
      ? [{ keys: ['F'], description: 'Toggle fullscreen' }]
      : []),
  ];
  protected readonly singleKeys = this.singleKeyShortcuts.flatMap(({ keys }) => keys).join(' and ');
}
