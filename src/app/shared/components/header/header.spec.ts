import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AudioService } from '../../../core/services/audio.service';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { MotionService } from '../../../core/services/motion.service';
import { PLANET_NAMES } from '../../../core/utils/planet-names';
import { ThemeService } from '../../../core/services/theme.service';
import { VoiceService } from '../../../core/services/voice.service';
import { Header } from './header';

describe('Header', () => {
  let fixture: ComponentFixture<Header>;
  let host: HTMLElement;
  const keyboard = {
    searchOpen: signal(false),
    helpOpen: signal(false),
    singleKeysEnabled: signal(true),
  };
  const theme = { theme: signal('dark'), toggle: vi.fn() };
  const audio = { isMuted: signal(false), toggleMute: vi.fn() };
  const voice = { isSupported: true, isListening: signal(false), toggle: vi.fn() };
  const motion = {
    isPaused: signal(false),
    isReducedBySystem: signal(false),
    togglePaused: vi.fn(),
  };
  const fullscreen = { isSupported: true, isFullscreen: signal(false), toggle: vi.fn() };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: KeyboardService, useValue: keyboard },
        { provide: ThemeService, useValue: theme },
        { provide: MotionService, useValue: motion },
        { provide: AudioService, useValue: audio },
        { provide: FullscreenService, useValue: fullscreen },
        { provide: VoiceService, useValue: voice },
      ],
    });
    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const button = (label: string) =>
    host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

  it('links to every page, without waiting for the data', () => {
    const links = [...host.querySelectorAll('nav a')].map((link) => link.getAttribute('href'));
    expect(links).toEqual(['/galaxy', ...PLANET_NAMES.map((name) => `/${name}`), '/discover']);
  });

  it('marks the current page', async () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView').mockClear();
    const open = async (url: string) => {
      await TestBed.inject(Router).navigateByUrl(url);
      await fixture.whenStable();
      return [...host.querySelectorAll('[aria-current]')].map((link) => [
        link.textContent.trim(),
        link.getAttribute('aria-current'),
      ]);
    };
    expect(await open('/mars')).toEqual([['Mars', 'page']]);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(scroll.mock.contexts[0]).toBe(host.querySelector('[aria-current]'));
    expect(await open('/discover')).toEqual([['Discover', 'page']]);
    // Pages without a link of their own
    expect(await open('/compare?planets=mars')).toEqual([['Discover', 'true']]);
    expect(await open('/')).toEqual([]);
  });

  it('opens search and help', () => {
    button('Search').click();
    button('Keyboard shortcuts').click();
    expect(keyboard.searchOpen()).toBe(true);
    expect(keyboard.helpOpen()).toBe(true);
  });

  it('turns voice commands on and shows that it is listening', () => {
    button('Voice commands').click();
    expect(voice.toggle).toHaveBeenCalled();
    voice.isListening.set(true);
    fixture.detectChanges();
    expect(button('Voice commands').getAttribute('aria-pressed')).toBe('true');
  });

  it('names each toggle after what it will do', () => {
    button('Switch to light theme').click();
    button('Mute sounds').click();
    button('Pause animations').click();
    expect(motion.togglePaused).toHaveBeenCalled();
    button('Enter fullscreen').click();
    expect(theme.toggle).toHaveBeenCalled();
    expect(audio.toggleMute).toHaveBeenCalled();
    expect(fullscreen.toggle).toHaveBeenCalled();

    theme.theme.set('light');
    audio.isMuted.set(true);
    motion.isPaused.set(true);
    fullscreen.isFullscreen.set(true);
    fixture.detectChanges();
    expect(button('Switch to dark theme')).not.toBeNull();
    expect(button('Unmute sounds')).not.toBeNull();
    expect(button('Play animations')).not.toBeNull();
    expect(button('Exit fullscreen')).not.toBeNull();
  });

  it('mentions the single character shortcuts only while they work', () => {
    const description = () =>
      document.getElementById(button('Keyboard shortcuts').getAttribute('aria-describedby') ?? '')
        ?.textContent ?? '';
    expect(description()).toContain('(?)');
    keyboard.singleKeysEnabled.set(false);
    fixture.detectChanges();
    expect(description()).not.toContain('(?)');
  });

  it('hides the buttons that would do nothing', () => {
    motion.isPaused.set(false);
    motion.isReducedBySystem.set(true);
    fixture.detectChanges();
    expect(button('Pause animations')).toBeNull();

    fullscreen.isFullscreen.set(false);
    fullscreen.isSupported = false;
    const other = TestBed.createComponent(Header);
    other.detectChanges();
    host = other.nativeElement as HTMLElement;
    expect(button('Enter fullscreen')).toBeNull();
    expect(button('Search')).not.toBeNull();
  });
});
