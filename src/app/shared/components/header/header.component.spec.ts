import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AudioService } from '../../../core/services/audio.service';
import { FullscreenService } from '../../../core/services/fullscreen.service';
import { KeyboardService } from '../../../core/services/keyboard.service';
import { providePlanets } from '../../../core/services/testing';
import { ThemeService } from '../../../core/services/theme.service';
import { VoiceService } from '../../../core/services/voice.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let host: HTMLElement;
  const keyboard = { searchOpen: signal(false), helpOpen: signal(false) };
  const theme = { theme: signal('dark'), toggle: jest.fn() };
  const audio = { isMuted: signal(false), toggleMute: jest.fn() };
  const voice = { isSupported: true, isListening: signal(false), toggle: jest.fn() };
  const fullscreen = { isFullscreen: signal(false), toggle: jest.fn() };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        providePlanets([{ name: 'earth' }, { name: 'mars' }]),
        { provide: KeyboardService, useValue: keyboard },
        { provide: ThemeService, useValue: theme },
        { provide: AudioService, useValue: audio },
        { provide: FullscreenService, useValue: fullscreen },
        { provide: VoiceService, useValue: voice },
      ],
    });
    fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  const button = (label: string) =>
    host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

  it('links to every page', () => {
    const links = [...host.querySelectorAll('nav a')].map((link) => link.getAttribute('href'));
    expect(links).toEqual(['/galaxy', '/earth', '/mars', '/compare']);
  });

  it('marks the current page', async () => {
    await TestBed.inject(Router).navigateByUrl('/mars');
    await fixture.whenStable();
    const current = host.querySelectorAll('[aria-current="page"]');
    expect([...current].map((link) => link.textContent.trim())).toEqual(['Mars']);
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
    button('Enter fullscreen').click();
    expect(theme.toggle).toHaveBeenCalled();
    expect(audio.toggleMute).toHaveBeenCalled();
    expect(fullscreen.toggle).toHaveBeenCalled();

    theme.theme.set('light');
    audio.isMuted.set(true);
    fullscreen.isFullscreen.set(true);
    fixture.detectChanges();
    expect(button('Switch to dark theme')).not.toBeNull();
    expect(button('Unmute sounds')).not.toBeNull();
    expect(button('Exit fullscreen')).not.toBeNull();
  });
});
