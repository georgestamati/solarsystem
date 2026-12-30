import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject } from 'rxjs';
import { KeyboardService } from '../../core/services/keyboard.service';
import { MotionService } from '../../core/services/motion.service';
import { type BodyFixture, providePlanets } from '../../../testing/planets';
import { SpeechService } from '../../core/services/speech.service';
import { type VoiceCommand, VoiceService } from '../../core/services/voice.service';
import { PlanetDetail } from './planet-detail';

const moon = (name: string, left = 0) => ({
  name,
  diameterKm: 397,
  pos: { top: 10, left, scale: 0.5 },
});

const PLANETS: BodyFixture[] = [
  {
    name: 'sun',
    diameterKm: 1_392_700,
    companions: [{ name: 'mars', pos: { top: 0, left: 0, scale: 1 } }],
  },
  {
    name: 'saturn',
    diameterKm: 120_536,
    hasRings: true,
    axialTiltDeg: 26.73,
    facts: ['It has rings'],
    moons: [moon('mimas'), moon('titan', 550)],
    introduction: ['Line one.', 'Line two.'],
    description: ['Mostly gas.'],
  },
  { name: 'mars', diameterKm: 6_792 },
  { name: 'earth', diameterKm: 12_756 },
  { name: 'uranus', moons: [{ ...moon('ariel'), hasPartialMap: true }] },
];

describe('PlanetDetail', () => {
  let fixture: ComponentFixture<PlanetDetail>;
  let host: HTMLElement;
  let commands$: Subject<VoiceCommand>;
  const speech = {
    isSupported: true,
    isSpeaking: signal(false),
    speak: vi.fn(),
    stop: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    speech.isSpeaking.set(false);
    commands$ = new Subject();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        providePlanets(PLANETS),
        { provide: VoiceService, useValue: { commands$ } },
        { provide: SpeechService, useValue: speech },
        { provide: MotionService, useValue: { isReduced: signal(true) } },
      ],
    });
    fixture = TestBed.createComponent(PlanetDetail);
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
    expect(panel()).toContain('120,536 km');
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
    const press = (key: string, modifiers = {}) => {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...modifiers,
      });
      host.querySelector('[aria-selected="true"]')!.dispatchEvent(event);
      fixture.detectChanges();
      return event.defaultPrevented;
    };

    expect(press('ArrowRight', { shiftKey: true })).toBe(true);
    expect(selectedTab()).toBe('Introduction');
    press('ArrowLeft');
    press('ArrowLeft');
    expect(selectedTab()).toBe('Description');
    press('Home');
    expect(selectedTab()).toBe('Profile');
    press('End');
    expect(selectedTab()).toBe('Description');
    expect(press('Escape')).toBe(false);
    // Goes back in the browser
    expect(press('ArrowLeft', { altKey: true })).toBe(false);
    expect(selectedTab()).toBe('Description');
  });

  it('describes each moon and opens its card towards the free side', () => {
    const [mimas, titan] = host.querySelectorAll('.moon');
    expect(mimas!.querySelector('button')!.getAttribute('aria-describedby')).toBe('moon-mimas');
    expect(mimas!.querySelector('#moon-mimas')!.textContent).toContain('397 km');
    expect(mimas!.classList).not.toContain('moon--flip');
    expect(titan!.classList).toContain('moon--flip');
  });

  it('opens a card on hover and on focus, and closes it on Escape', () => {
    const [mimas, titan] = host.querySelectorAll('.moon');
    const fire = (element: Element, type: string) => {
      element.dispatchEvent(new Event(type));
      fixture.detectChanges();
    };
    const openCard = () => host.querySelector('.moon--open strong')?.textContent;
    const escape = () => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
      document.dispatchEvent(event);
      fixture.detectChanges();
      return event.defaultPrevented;
    };

    fire(mimas!, 'focusin');
    expect(openCard()).toBe('Mimas');
    fire(titan!, 'mouseenter');
    expect(openCard()).toBe('Titan');
    fire(titan!, 'mouseleave');
    expect(openCard()).toBe('Mimas');
    fire(mimas!, 'focusout');
    expect(openCard()).toBeUndefined();

    // The keyboard moves on while the pointer rests.
    fire(titan!, 'mouseenter');
    fire(mimas!, 'focusin');
    expect(openCard()).toBe('Mimas');
    fire(mimas!, 'focusout');
    expect(openCard()).toBe('Titan');
    fire(titan!, 'mouseleave');

    fire(titan!, 'mouseenter');
    expect(escape()).toBe(true);
    expect(openCard()).toBeUndefined();
    // Nothing is open any more, so the key may now leave the page.
    expect(escape()).toBe(false);
  });

  it('points at the moon in the address', () => {
    document.body.append(host);
    fixture.componentRef.setInput('moon', 'titan');
    fixture.detectChanges();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Titan');
    expect(host.querySelector('.moon--open strong')?.textContent).toBe('Titan');
  });

  it('leaves Escape to an open dialog, and forgets the card on another planet', () => {
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    host.querySelector('.moon')!.dispatchEvent(new Event('mouseenter'));
    vi.spyOn(TestBed.inject(KeyboardService), 'isDialogOpen').mockReturnValue(true);
    document.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(false);

    open('mars');
    open('saturn');
    expect(host.querySelector('.moon--open')).toBeNull();
  });

  it("links the Sun's companions to their own pages", () => {
    open('sun');
    const link = host.querySelector<HTMLElement>('.moon a')!;
    expect(link.getAttribute('href')).toBe('/mars');
    expect(link.style.backgroundImage).toContain('img/planets/mars.jpg');
    expect(host.querySelector('#moon-mars')!.textContent).toContain('6,792 km');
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

  it('says in the gallery why a map is half dark', () => {
    open('uranus');
    expect(fixture.componentInstance.galleryImages().at(-1)?.caption).toContain('no spacecraft');
    expect(host.querySelector('.moon__disc--partial')).not.toBeNull();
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

  it('shows nothing until the data has been loaded', () => {
    open('pluto');
    expect(heading()).toBeUndefined();
    expect(fixture.componentInstance.galleryImages()).toEqual([]);
  });

  it('follows voice commands', () => {
    command({ type: 'tab', tab: 'intro' });
    expect(selectedTab()).toBe('Introduction');
    command({ type: 'gallery' });
    expect(host.querySelector('dialog')!.open).toBe(true);
  });
});
