import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { KeyboardHelp } from './keyboard-help';

describe('KeyboardHelp', () => {
  const setup = (isSupported = true) => {
    const keyboard = {
      helpOpen: signal(true),
      singleKeysEnabled: signal(true),
      toggleSingleKeys: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: KeyboardService, useValue: keyboard },
        { provide: FullscreenService, useValue: { isSupported } },
      ],
    });
    const fixture = TestBed.createComponent(KeyboardHelp);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const keys = [...host.querySelectorAll('tr')].map((row) =>
      [...row.querySelectorAll('kbd')].map((key) => key.textContent).join('+'),
    );
    return { fixture, host, keyboard, keys };
  };

  it('lists the shortcuts', () => {
    expect(setup().keys).toEqual(['Ctrl+K', '←+→', 'Esc', '?', 'F']);
  });

  it('leaves out fullscreen where the browser does not support it', () => {
    const { host, keys } = setup(false);
    expect(keys).not.toContain('F');
    expect(host.querySelector('label')?.textContent).toContain('(?)');
  });

  it('closes from its button', () => {
    const { fixture, host, keyboard } = setup();
    expect(host.querySelector('dialog')?.open).toBe(true);
    host.querySelector<HTMLElement>('[aria-label="Close"]')!.click();
    fixture.detectChanges();
    expect(keyboard.helpOpen()).toBe(false);
    expect(host.querySelector('dialog')?.open).toBe(false);
  });

  it('switches the single character shortcuts off', () => {
    const { fixture, host, keyboard } = setup();
    const checkbox = host.querySelector<HTMLInputElement>('input[type=checkbox]')!;
    expect(checkbox.checked).toBe(true);
    checkbox.click();
    expect(keyboard.toggleSingleKeys).toHaveBeenCalledTimes(1);

    keyboard.singleKeysEnabled.set(false);
    fixture.detectChanges();
    expect(host.querySelectorAll('tr')).toHaveLength(3);
  });
});
