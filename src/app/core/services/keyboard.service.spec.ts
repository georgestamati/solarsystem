import { type Mock } from 'vitest';
import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { FullscreenService } from './fullscreen.service';
import { KeyboardService } from './keyboard.service';
import { providePlanets } from '../../../testing/planets';

describe('KeyboardService', () => {
  let service: KeyboardService;
  let router: { url: string; navigateByUrl: Mock };
  let fullscreen: { toggle: Mock };
  /** What the service finds when it looks for an open dialog. */
  let openDialog: Element | null;
  let handler: (event: Partial<KeyboardEvent>) => void;

  beforeEach(() => {
    router = { url: '/earth', navigateByUrl: vi.fn().mockResolvedValue(true) };
    fullscreen = { toggle: vi.fn() };
    openDialog = null;
    TestBed.configureTestingModule({
      providers: [
        providePlanets([{ name: 'sun' }, { name: 'earth' }, { name: 'mars' }]),
        { provide: Router, useValue: router },
        { provide: FullscreenService, useValue: fullscreen },
        {
          provide: DOCUMENT,
          useValue: {
            addEventListener: (_type: string, listener: typeof handler) => (handler = listener),
            querySelector: () => openDialog,
          },
        },
      ],
    });
    service = TestBed.inject(KeyboardService);
  });

  const press = (key: string, options: Partial<KeyboardEvent> = {}, tag = 'body') => {
    const preventDefault = vi.fn();
    handler({ key, target: document.createElement(tag), preventDefault, ...options });
    return preventDefault;
  };

  it.each([{ ctrlKey: true }, { metaKey: true }])('toggles search with K and %o', (modifier) => {
    expect(press('k', modifier)).toHaveBeenCalled();
    expect(service.searchOpen()).toBe(true);
    press('k', modifier, 'input');
    expect(service.searchOpen()).toBe(false);
  });

  it('opens search with Caps Lock on', () => {
    press('K', { ctrlKey: true });
    expect(service.searchOpen()).toBe(true);
  });

  it.each([{ shiftKey: true }, { altKey: true }])('leaves Ctrl+K with %o alone', (modifier) => {
    expect(press('K', { ctrlKey: true, ...modifier })).not.toHaveBeenCalled();
    expect(service.searchOpen()).toBe(false);
  });

  it('toggles help with ?', () => {
    press('?', { shiftKey: true });
    expect(service.helpOpen()).toBe(true);
    press('?', { shiftKey: true });
    expect(service.helpOpen()).toBe(false);
    press('?', { ctrlKey: true });
    expect(service.helpOpen()).toBe(false);
  });

  it('toggles fullscreen with F', () => {
    press('f');
    press('F'); // with Caps Lock on
    expect(fullscreen.toggle).toHaveBeenCalledTimes(2);
  });

  it('goes to the galaxy with Escape', () => {
    press('Escape');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/galaxy');
  });

  it.each([
    ['ArrowLeft', '/earth', '/sun'],
    ['ArrowRight', '/earth', '/mars'],
    ['ArrowLeft', '/sun', '/mars'],
    ['ArrowRight', '/mars', '/sun'],
  ])('%s on %s goes to %s', (key, url, target) => {
    router.url = url;
    press(key);
    expect(router.navigateByUrl).toHaveBeenCalledWith(target);
  });

  it('does not change the planet outside the planet pages', () => {
    router.url = '/compare';
    press('ArrowRight');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('leaves combinations to the browser, such as Alt+Left to go back', () => {
    press('ArrowLeft', { altKey: true });
    press('f', { ctrlKey: true });
    press('ArrowRight', { metaKey: true });
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(fullscreen.toggle).not.toHaveBeenCalled();
  });

  it.each(['input', 'textarea'])('leaves typing in an %s alone', (tag) => {
    press('ArrowRight', {}, tag);
    press('f', {}, tag);
    press('?', {}, tag);
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(fullscreen.toggle).not.toHaveBeenCalled();
    expect(service.helpOpen()).toBe(false);
  });

  it('leaves the keyboard to an open dialog', () => {
    openDialog = document.createElement('dialog');
    press('Escape');
    press('ArrowRight');
    press('?');
    press('k', { ctrlKey: true });
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(service.helpOpen()).toBe(false);
    expect(service.searchOpen()).toBe(false);
  });
});
