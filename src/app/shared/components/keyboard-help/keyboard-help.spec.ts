import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { KeyboardHelp } from './keyboard-help';

describe('KeyboardHelp', () => {
  it('lists the shortcuts and closes from its button', () => {
    const helpOpen = signal(true);
    TestBed.configureTestingModule({
      providers: [{ provide: KeyboardService, useValue: { helpOpen } }],
    });
    const fixture = TestBed.createComponent(KeyboardHelp);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('dialog')?.open).toBe(true);
    expect(host.querySelectorAll('tr')).toHaveLength(5);

    host.querySelector<HTMLElement>('[aria-label="Close"]')!.click();
    fixture.detectChanges();
    expect(helpOpen()).toBe(false);
    expect(host.querySelector('dialog')?.open).toBe(false);
  });
});
