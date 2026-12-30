import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { App } from './app';
import { KeyboardService } from './core/services/keyboard.service';
import { PlanetDataService } from './core/services/planet-data.service';
import { ThemeService } from './core/services/theme.service';

const makeKbStub = () => ({
  searchOpen: signal(false),
  helpOpen: signal(false),
  currentPlanet: signal(null as string | null),
  navigatePrev: jest.fn(),
  navigateNext: jest.fn(),
});

const makeThemeStub = () => ({
  theme: signal<'dark' | 'light'>('dark'),
  toggle: jest.fn(),
});

describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([{ path: 'next', children: [] }]),
        { provide: KeyboardService, useValue: makeKbStub() },
        { provide: PlanetDataService, useValue: { planets: signal([]), error: signal(undefined) } },
        { provide: ThemeService, useValue: makeThemeStub() },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  it('should create the root component', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should contain a router-outlet', () => {
    const outlet = fixture.nativeElement.querySelector('router-outlet');
    expect(outlet).not.toBeNull();
  });

  it('shows each new page from the top', async () => {
    const main = (fixture.nativeElement as HTMLElement).querySelector('main')!;
    main.scrollTop = 300;
    await TestBed.inject(Router).navigateByUrl('/next');
    expect(main.scrollTop).toBe(0);
  });
});
