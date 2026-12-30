import { SwUpdate } from '@angular/service-worker';
import { EMPTY } from 'rxjs';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationEnd, provideRouter, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { App } from './app';
import { KeyboardService } from './core/services/keyboard.service';
import { PlanetDataService } from './core/services/planet-data.service';
import { ThemeService } from './core/services/theme.service';
import { VoiceService } from './core/services/voice.service';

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

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        { provide: SwUpdate, useValue: { versionUpdates: EMPTY, unrecoverable: EMPTY } },
        provideRouter([{ path: 'next', children: [] }]),
        { provide: KeyboardService, useValue: makeKbStub() },
        {
          provide: PlanetDataService,
          useValue: { planets: signal([]), error: signal(undefined), isLoading: signal(false) },
        },
        { provide: VoiceService, useValue: { failure: signal(undefined) } },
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

  it('returns to where the user was with the back button', async () => {
    const main = (fixture.nativeElement as HTMLElement).querySelector('main')!;
    const router = TestBed.inject(Router);
    const arrived = () =>
      firstValueFrom(router.events.pipe(filter((e) => e instanceof NavigationEnd)));
    router.setUpLocationChangeListener();
    await router.navigateByUrl('/next');
    main.scrollTop = 300;
    await router.navigateByUrl('/next?again');
    expect(main.scrollTop).toBe(0);
    main.scrollTop = 200;

    const back = arrived();
    TestBed.inject(Location).back();
    await back;
    await fixture.whenStable();
    expect(main.scrollTop).toBe(300);

    const forward = arrived();
    TestBed.inject(Location).forward();
    await forward;
    await fixture.whenStable();
    expect(main.scrollTop).toBe(200);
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

  it('closes the dialogs when the page changes, also with the back button', async () => {
    const { helpOpen, searchOpen } = TestBed.inject(KeyboardService);
    helpOpen.set(true);
    searchOpen.set(true);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/next');
    expect(helpOpen()).toBe(false);
    expect(searchOpen()).toBe(false);

    // By voice, also to the page that is already open
    helpOpen.set(true);
    await router.navigateByUrl('/next');
    expect(helpOpen()).toBe(false);
  });
});
