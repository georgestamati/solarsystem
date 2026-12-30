import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { MotionService } from '../../core/services/motion.service';
import { type Moon, type Planet } from '../../core/services/planet-data.service';
import { providePlanets } from '../../core/services/testing';
import { SpeechService } from '../../core/services/speech.service';
import { type VoiceCommand, VoiceService } from '../../core/services/voice.service';
import { PlanetDetailComponent } from './planet-detail.component';

const moon = (name: string, left = '0'): Moon => ({
  name,
  description: { diameter: `${name} km` },
  pos: { top: '10', left, scale: '0.5' },
});

const PLANETS: Planet[] = [
  { name: 'sun', diameterKm: 1_392_700, moons: [moon('mars')] },
  {
    name: 'saturn',
    diameterKm: 120_536,
    rings: '.rings',
    description: { diameter: '120 536 km' },
    facts: ['It has rings'],
    moons: [moon('mimas'), moon('titan', '550')],
    contents: {
      profile: { title: 'Profile' },
      introduction: { title: 'About Saturn', content: ['Line one.', 'Line two.'] },
      description: { title: 'Structure', content: ['Mostly gas.'] },
    },
  },
  { name: 'mars', diameterKm: 6_792 },
  { name: 'earth', diameterKm: 12_756 },
];

describe('PlanetDetailComponent', () => {
  let fixture: ComponentFixture<PlanetDetailComponent>;
  let host: HTMLElement;
  let navigate: jest.SpyInstance;
  let commands$: Subject<VoiceCommand>;
  const speech = {
    isSupported: true,
    isSpeaking: signal(false),
    speak: jest.fn(),
    stop: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    speech.isSpeaking.set(false);
    commands$ = new Subject();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        providePlanets(PLANETS),
        { provide: VoiceService, useValue: { commands$ } },
        { provide: SpeechService, useValue: speech },
        { provide: MotionService, useValue: { isReduced: signal(true) } },
      ],
    });
    navigate = jest.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(PlanetDetailComponent);
    host = fixture.nativeElement as HTMLElement;
    open('saturn');
  });

  const open = (name: string) => {
    fixture.componentRef.setInput('planetName', name);
    fixture.detectChanges();
  };
  const click = (label: string) => {
    [...host.querySelectorAll('button')].find((b) => b.textContent.trim() === label)!.click();
    fixture.detectChanges();
  };
  const command = (cmd: VoiceCommand) => {
    commands$.next(cmd);
    fixture.detectChanges();
  };
  const heading = () => host.querySelector('h1')?.textContent;
  const panel = () => host.querySelector('[role="tabpanel"]')!.textContent;
  const selectedTab = () => host.querySelector('[aria-selected="true"]')?.textContent.trim();

  it('shows the planet with its profile first', () => {
    expect(heading()).toBe('Saturn');
    expect(selectedTab()).toBe('Profile');
    expect(panel()).toContain('120 536 km');
  });

  it('draws rings only around the planets that have them', () => {
    expect(host.querySelector('.planet__rings')).not.toBeNull();
    open('mars');
    expect(host.querySelector('.planet__rings')).toBeNull();
  });

  it('switches tabs, and starts over on another planet', () => {
    click('Introduction');
    expect(panel()).toContain('Line one.');
    click('Description');
    expect(panel()).toContain('Mostly gas.');
    open('mars');
    expect(selectedTab()).toBe('Profile');
  });

  it('moves between tabs with the arrow keys, without leaving the planet', () => {
    const outside = jest.fn();
    host.addEventListener('keydown', outside);
    const press = (key: string) => {
      host
        .querySelector('[aria-selected="true"]')!
        .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      fixture.detectChanges();
    };

    press('ArrowRight');
    expect(selectedTab()).toBe('Introduction');
    press('ArrowLeft');
    press('ArrowLeft');
    expect(selectedTab()).toBe('Description');
    expect(outside).not.toHaveBeenCalled();

    press('Home');
    expect(outside).toHaveBeenCalledTimes(1);
  });

  it('describes each moon and opens its card towards the free side', () => {
    const [mimas, titan] = host.querySelectorAll('.moon');
    expect(mimas!.querySelector('button')!.getAttribute('aria-describedby')).toBe('moon-mimas');
    expect(mimas!.querySelector('#moon-mimas')!.textContent).toContain('mimas km');
    expect(mimas!.classList).not.toContain('moon--flip');
    expect(titan!.classList).toContain('moon--flip');
  });

  it("links the Sun's companions to their own pages", () => {
    open('sun');
    const link = host.querySelector<HTMLElement>('.moon a')!;
    expect(link.getAttribute('href')).toBe('/mars');
    expect(link.style.backgroundImage).toContain('img/planets/mars.jpg');
  });

  it('compares the size with Earth, except for Earth itself', () => {
    expect(host.querySelector('app-size-comparison')).not.toBeNull();
    open('earth');
    expect(host.querySelector('app-size-comparison')).toBeNull();
  });

  it('shows the planet and its moons in the gallery', () => {
    click('View images');
    expect(host.querySelector('img')?.getAttribute('src')).toBe('img/planets/saturn-hd.jpg');
    expect(fixture.componentInstance.galleryImages().map((image) => image.caption)).toEqual([
      'Saturn',
      'Mimas',
      'Titan',
    ]);
    open('sun');
    expect(fixture.componentInstance.galleryOpen()).toBe(false);
    expect(fixture.componentInstance.galleryImages()[1]?.src).toBe('img/planets/mars-hd.jpg');
  });

  it('reads the active text aloud, and stops on demand', () => {
    click('Introduction');
    click('Read aloud');
    expect(speech.speak).toHaveBeenCalledWith('Line one. Line two.');

    speech.isSpeaking.set(true);
    fixture.detectChanges();
    click('Stop reading');
    expect(speech.stop).toHaveBeenCalledTimes(1);
  });

  it('stops reading when the text goes away', () => {
    click('Introduction');
    click('Description');
    expect(speech.stop).toHaveBeenCalledTimes(1);
    open('mars');
    expect(speech.stop).toHaveBeenCalledTimes(2);
    open('saturn');
    click('Introduction');
    fixture.destroy();
    expect(speech.stop).toHaveBeenCalledTimes(3);
  });

  it('goes to the galaxy when the planet does not exist', () => {
    expect(navigate).not.toHaveBeenCalled();
    open('pluto');
    expect(heading()).toBeUndefined();
    expect(fixture.componentInstance.galleryImages()).toEqual([]);
    expect(navigate).toHaveBeenCalledWith('/galaxy');
  });

  it('follows voice commands', () => {
    command({ type: 'tab', tab: 'intro' });
    expect(selectedTab()).toBe('Introduction');
    command({ type: 'gallery' });
    expect(host.querySelector('dialog')!.open).toBe(true);
  });
});
