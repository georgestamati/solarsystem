import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { App } from './app';
import { KeyboardService } from './core/services/keyboard.service';
import { PlanetDataService } from './core/services/planet-data.service';
import { ThemeService } from './core/services/theme.service';
import { type VoiceCommand, VoiceService } from './core/services/voice.service';

const makeKbStub = () => ({
  searchOpen: signal(false),
  helpOpen: signal(false),
  singleKeysEnabled: signal(true),
});

const makeThemeStub = () => ({
  theme: signal<'dark' | 'light'>('dark'),
  toggle: vi.fn(),
});

describe('App', () => {
  let fixture: ComponentFixture<App>;
  const commands$ = new Subject<VoiceCommand>();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: 'next', children: [] }]),
        { provide: KeyboardService, useValue: makeKbStub() },
        {
          provide: PlanetDataService,
          useValue: { planets: signal([]), error: signal(undefined), isLoading: signal(false) },
        },
        { provide: VoiceService, useValue: { commands$ } },
        { provide: ThemeService, useValue: makeThemeStub() },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  it('shows each new page from the top', async () => {
    const main = (fixture.nativeElement as HTMLElement).querySelector('main')!;
    main.scrollTop = 300;
    await TestBed.inject(Router).navigateByUrl('/next');
    expect(main.scrollTop).toBe(0);
  });

  it('moves the focus to a new page, but not on the first load', async () => {
    const main = (fixture.nativeElement as HTMLElement).querySelector('main')!;
    const focus = vi.spyOn(main, 'focus');
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/next');
    expect(focus).not.toHaveBeenCalled();
    await router.navigateByUrl('/next?again');
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('has a link that skips the navigation', () => {
    const host = fixture.nativeElement as HTMLElement;
    const focus = vi.spyOn(host.querySelector('main')!, 'focus');
    host.querySelector<HTMLElement>('.skip-link')!.click();
    expect(focus).toHaveBeenCalled();
  });

  it('navigates by voice', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    commands$.next({ type: 'gallery' });
    expect(navigate).not.toHaveBeenCalled();
    commands$.next({ type: 'navigate', planet: 'mars' });
    expect(navigate).toHaveBeenLastCalledWith('/mars');
    commands$.next({ type: 'home' });
    expect(navigate).toHaveBeenLastCalledWith('/galaxy');
  });

  it('closes the dialogs when the page changes, also with the back button', async () => {
    const { helpOpen, searchOpen } = TestBed.inject(KeyboardService);
    helpOpen.set(true);
    searchOpen.set(true);
    await TestBed.inject(Router).navigateByUrl('/next');
    expect(helpOpen()).toBe(false);
    expect(searchOpen()).toBe(false);
  });
});
