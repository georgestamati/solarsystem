import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AudioService } from '../../core/services/audio.service';
import { MotionService } from '../../core/services/motion.service';
import { PlanetDataService } from '../../core/services/planet-data.service';
import { toDateValue } from '../../core/utils/dates';
import { heliocentricLongitude } from '../../core/utils/orbits';
import { aBody } from '../../../testing/planets';
import { Galaxy } from './galaxy';

const PLANETS = [
  aBody({ name: 'sun', companions: [] }),
  aBody({ name: 'earth', orbitDays: 365.25, axialTiltDeg: 23.44 }),
  aBody({ name: 'mars', orbitDays: 730.5, axialTiltDeg: 25.19 }),
  aBody({ name: 'saturn', hasRings: true }),
  aBody({ name: 'uranus', orbitDays: 3652.5, axialTiltDeg: 100 }),
];

const ORBIT_MS = 40_000;

const makeStubs = () => ({
  isReduced: signal(false),
  data: { planets: signal(PLANETS) },
  audio: { playClick: vi.fn() },
});

describe('Galaxy', () => {
  let fixture: ComponentFixture<Galaxy>;
  let comp: Galaxy;
  let host: HTMLElement;
  let stubs: ReturnType<typeof makeStubs>;
  const updatePlaybackRate = vi.fn();
  const animation = { currentTime: 0, playbackRate: 1 };

  beforeEach(() => {
    updatePlaybackRate.mockReset();
    // jsdom has no Web Animations: give every orbit one animation.
    vi.spyOn(Element.prototype, 'getAnimations').mockReturnValue([
      Object.assign(animation, {
        currentTime: 5000,
        playbackRate: 1,
        effect: { getTiming: () => ({ duration: ORBIT_MS }) },
        updatePlaybackRate,
      }) as unknown as Animation,
    ]);

    stubs = makeStubs();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: PlanetDataService, useValue: stubs.data },
        { provide: AudioService, useValue: stubs.audio },
        { provide: MotionService, useValue: { isReduced: stubs.isReduced } },
      ],
    });
    fixture = TestBed.createComponent(Galaxy);
    comp = fixture.componentInstance;
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const buttonLabelled = (label: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('.controls button')].find((button) =>
      button.textContent.includes(label),
    )!;

  const dateField = () => host.querySelector<HTMLInputElement>('input[type=date]')!;

  it('renders every body as a link to its page', () => {
    const links = [...host.querySelectorAll('a.planet')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/sun',
      '/earth',
      '/mars',
      '/saturn',
      '/uranus',
    ]);
    expect(links[1]?.getAttribute('aria-label')).toBe('Open Earth details');
  });

  it('draws rings only around the planets that have them', () => {
    expect(host.querySelectorAll('.planet__rings')).toHaveLength(1);
    expect(host.querySelector('.orbit--saturn .planet__rings')).not.toBeNull();
  });

  it('plays a click when a planet is opened', () => {
    host.querySelector<HTMLElement>('.orbit--mars a')!.click();
    expect(stubs.audio.playClick).toHaveBeenCalled();
  });

  it('opens the planet nearest to a near miss, as fingers are larger than planets', () => {
    const placeAt = (name: string, x: number) => {
      const link = host.querySelector<HTMLElement>(`.orbit--${name} a`)!;
      vi.spyOn(link, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, 100, 6, 6));
      return vi.spyOn(link, 'click').mockImplementation(() => undefined);
    };
    const earth = placeAt('earth', 100);
    const mars = placeAt('mars', 130);
    const click = (target: string, clientX: number, pointerType = 'touch') =>
      host
        .querySelector(target)!
        .dispatchEvent(
          new PointerEvent('click', { bubbles: true, clientX, clientY: 103, pointerType }),
        );

    click('.scene', 120);
    expect(mars).toHaveBeenCalledTimes(1);
    click('.scene', 200);
    click('.scene', 120, 'mouse');
    click('.orbit--sun a', 104);
    expect(earth).not.toHaveBeenCalled();
    expect(mars).toHaveBeenCalledTimes(1);
  });

  it('runs at real speed by default', () => {
    expect(comp.speedMode()).toBe('real');
    expect(updatePlaybackRate).toHaveBeenLastCalledWith(1);
  });

  it('gives every orbit the same period in uniform mode', () => {
    buttonLabelled('Uniform').click();
    fixture.detectChanges();
    expect(updatePlaybackRate).toHaveBeenLastCalledWith(ORBIT_MS / 10_000);
  });

  it('switches to custom mode, at exactly that speed, when the slider moves', () => {
    const slider = host.querySelector<HTMLInputElement>('.controls__slider')!;
    slider.value = '50';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(comp.speedMode()).toBe('custom');
    expect(updatePlaybackRate).toHaveBeenLastCalledWith(50);
  });

  it('enables custom mode from its button', () => {
    buttonLabelled('×').click();
    expect(comp.speedMode()).toBe('custom');
  });

  it.each(['abc', '0', '-1'])('ignores the invalid speed %s', (value) => {
    comp.onCustomSpeedChange({ target: { value } } as unknown as Event);
    expect(comp.customSpeed()).toBe(1);
    expect(comp.speedMode()).toBe('real');
  });

  it('applies the current speed to planets that load later', () => {
    comp.onCustomSpeedChange({ target: { value: '3' } } as unknown as Event);
    fixture.detectChanges();
    updatePlaybackRate.mockReset();

    stubs.data.planets.set([...PLANETS, aBody({ name: 'venus' })]);
    fixture.detectChanges();
    expect(updatePlaybackRate).toHaveBeenCalledWith(3);
  });

  it('turns and tilts each body as the data says', () => {
    const styles = ['sun', 'earth', 'mars', 'uranus'].map((name) => {
      const { style } = host.querySelector<HTMLElement>(`.orbit--${name}`)!;
      return [style.getPropertyValue('--period'), style.getPropertyValue('--axis')];
    });
    expect(styles).toEqual([
      ['0s', '0deg'],
      ['10s', '23.44deg'],
      ['20s', '25.19deg'],
      ['100s', '-80deg'],
    ]);
    expect(host.querySelectorAll('.orbit--saturn [class*=ring]').length).toBeGreaterThan(0);
    expect(host.querySelectorAll('.orbit--mars [class*=ring]')).toHaveLength(0);
  });

  it('has no speed control while motion is reduced', () => {
    stubs.isReduced.set(true);
    fixture.detectChanges();
    expect(host.querySelector('.controls__slider')).toBeNull();
    expect(dateField()).not.toBeNull();
  });

  describe('on a date', () => {
    const phases = () =>
      ['earth', 'mars'].map((name) =>
        Number(
          host.querySelector<HTMLElement>(`.orbit--${name}`)!.style.getPropertyValue('--phase'),
        ),
      );
    const pick = (value: string) => {
      dateField().value = value;
      dateField().dispatchEvent(new Event('change'));
      fixture.detectChanges();
    };

    it('starts with the sky of today, moving', () => {
      expect(dateField().value).toBe('');
      expect(phases()[0]).toBeCloseTo(heliocentricLongitude('earth', new Date()) / 360, 3);
    });

    it('puts the planets in their places, holds them there, and has an address', () => {
      const location = TestBed.inject(Location);
      pick('2022-12-08'); // Mars and Earth on the same side of the Sun
      const [earth = 0, mars = 1] = phases();
      expect(Math.abs(earth - mars)).toBeLessThan(0.005);
      expect(animation.currentTime).toBe(0);
      expect(animation.playbackRate).toBe(0);
      expect(buttonLabelled('Real').getAttribute('aria-pressed')).toBe('false');
      expect(location.path()).toBe('/galaxy?date=2022-12-08');

      buttonLabelled('Real').click();
      fixture.detectChanges();
      expect(phases()).toEqual([earth, mars]);
      expect(updatePlaybackRate).toHaveBeenLastCalledWith(1);
      expect(dateField().value).toBe('');
      expect(location.path()).toBe('/galaxy');
    });

    it('shows today on demand', () => {
      buttonLabelled('Today').click();
      fixture.detectChanges();
      expect(dateField().value).toBe(toDateValue(new Date()));
      expect(animation.playbackRate).toBe(0);
    });

    it('takes the date from the address', () => {
      fixture.componentRef.setInput('date', '1969-07-20');
      fixture.detectChanges();
      expect(dateField().value).toBe('1969-07-20');
      fixture.componentRef.setInput('date', 'soon');
      fixture.detectChanges();
      expect(dateField().value).toBe('');
      expect(updatePlaybackRate).toHaveBeenLastCalledWith(1);
    });

    it('moves on when the date is cleared', () => {
      pick('2022-12-08');
      pick('');
      expect(updatePlaybackRate).toHaveBeenLastCalledWith(1);
    });

    it('goes back to the state of the address when its own link is used', async () => {
      const router = TestBed.inject(Router);
      await router.navigateByUrl('/galaxy');
      pick('2022-12-08');
      await router.navigateByUrl('/galaxy', { onSameUrlNavigation: 'reload' });
      fixture.detectChanges();
      expect(dateField().value).toBe('');
      expect(updatePlaybackRate).toHaveBeenLastCalledWith(1);
    });

    it('explains which days it can show, once the user has left the field', () => {
      pick('1066-10-14');
      expect(dateField().getAttribute('aria-invalid')).toBe('false');
      dateField().dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      expect(dateField().getAttribute('aria-invalid')).toBe('true');
      expect(host.querySelector('#date-error')!.textContent).toContain('from 1800 to 2050');

      buttonLabelled('Real').click();
      fixture.detectChanges();
      expect(dateField().value).toBe('');
      expect(dateField().getAttribute('aria-invalid')).toBe('false');
    });

    it('ignores days it cannot calculate', () => {
      pick('1066-10-14');
      expect(animation.playbackRate).toBe(1);
    });
  });
});
