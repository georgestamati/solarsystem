import { type Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { FullscreenService } from './fullscreen.service';
import { KeyboardService } from './keyboard.service';
import { providePlanets } from '../../../testing/planets';

describe('KeyboardService', () => {
  let service: KeyboardService;
  let target: HTMLElement;
  let router: { url: string; navigateByUrl: Mock };
  let fullscreen: { toggle: Mock };

  beforeEach(() => {
    localStorage.clear();
    router = { url: '/earth', navigateByUrl: vi.fn().mockResolvedValue(true) };
    fullscreen = { toggle: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        providePlanets([{ name: 'sun' }, { name: 'earth' }, { name: 'mars' }]),
        { provide: Router, useValue: router },
        { provide: FullscreenService, useValue: fullscreen },
      ],
    });
    // Services of earlier tests go on listening to the window, but not to this one.
    vi.spyOn(window, 'addEventListener').mockImplementation((_type, listener) => {
      target.addEventListener('keydown', listener);
    });
    target = document.body.appendChild(document.createElement('div'));
    service = TestBed.inject(KeyboardService);
  });
  afterEach(() => {
    target.remove();
    vi.restoreAllMocks();
  });

  /** Presses a key and says whether the browser was kept from handling it. */
  const press = (key: string, options: KeyboardEventInit = {}, tag = 'div') => {
    const element = target.appendChild(document.createElement(tag));
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...options,
    });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it.each([{ ctrlKey: true }, { metaKey: true }])('toggles search with K and %o', (modifier) => {
    expect(press('k', modifier)).toBe(true);
    expect(service.searchOpen()).toBe(true);
    press('k', modifier, 'input');
    expect(service.searchOpen()).toBe(false);
  });

  it('opens search with Caps Lock on', () => {
    press('K', { ctrlKey: true });
    expect(service.searchOpen()).toBe(true);
  });

  it.each([{ shiftKey: true }, { altKey: true }])('leaves Ctrl+K with %o alone', (modifier) => {
    expect(press('K', { ctrlKey: true, ...modifier })).toBe(false);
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
    ['ArrowRight', '/earth?from=mail', '/mars'],
    ['ArrowLeft', '/earth#top', '/sun'],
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
    target.appendChild(document.createElement('dialog')).open = true;
    expect(service.isDialogOpen()).toBe(true);
    press('Escape');
    press('ArrowRight');
    press('?');
    press('k', { ctrlKey: true });
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(service.helpOpen()).toBe(false);
    expect(service.searchOpen()).toBe(false);
  });

  it.each(['checkbox', 'range'])('works while the focus is on a %s', (type) => {
    const field = target.appendChild(document.createElement('input'));
    field.type = type;
    const send = (key: string) =>
      field.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    send('?');
    expect(service.helpOpen()).toBe(true);
    send('ArrowRight'); // moves a slider
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  it('counts a key that is held down once, except for the arrow keys', () => {
    const repeat = true;
    press('f', { repeat });
    press('?', { repeat });
    press('Escape', { repeat });
    expect(press('k', { ctrlKey: true, repeat })).toBe(true);
    expect(fullscreen.toggle).not.toHaveBeenCalled();
    expect(service.helpOpen()).toBe(false);
    expect(service.searchOpen()).toBe(false);
    expect(router.navigateByUrl).not.toHaveBeenCalled();

    press('ArrowRight', { repeat });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/mars');
  });

  it('can do without the single character shortcuts, and remembers that', () => {
    service.toggleSingleKeys();
    press('f');
    press('?');
    expect(fullscreen.toggle).not.toHaveBeenCalled();
    expect(service.helpOpen()).toBe(false);
    press('Escape');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/galaxy');

    const nextVisit = TestBed.runInInjectionContext(() => new KeyboardService());
    expect(nextVisit.singleKeysEnabled()).toBe(false);
  });

  it('leaves keys alone that a component has handled', () => {
    target.addEventListener('keydown', (event) => event.preventDefault(), { capture: true });
    press('Escape');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
